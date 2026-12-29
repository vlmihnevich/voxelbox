// A disposable black-box comparison. No host mounts or desktop access.
// The Wine prefix, reference installation and input models are RAM-only.
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { setTimeout as delay } from "node:timers/promises";
const digest = "58320b90be00742cac2984ac6ddcc2cdd773d0b18a4212a1560b52b082e4d873";
const options = { maxBuffer: 64 * 1024 * 1024, timeout: 75000 };
const [action, ...args] = process.argv.slice(2);
// Independent UI, model and scene probes can use their own disposable
// desktops. Every operation still verifies the reference distribution label.
const slot = process.env.VOXELBOX_REFERENCE_SLOT ?? "qa";
if (!["qa", "lead", "world"].includes(slot)) throw Error("Unknown reference slot.");
const container = "voxelbox-mv-check" + (slot === "qa" ? "" : "-" + slot);
const folder = "MagicaVoxel-0.99.7.2-win64";
const run = (argv, input) => execFileSync("docker", argv, { ...options, input });
const exec = (argv, input) => run(["exec", ...(input ? ["-i"] : []), container, ...argv], input);
const script = (cmd, input) => exec(["sh", "-ec", cmd], input);
const input = (name, bytes) => exec(["sh", "-ec", 'cat > "$1"', "input", name], bytes);
const check = () => {
  const label = run([
    "inspect",
    "--type",
    "container",
    "--format",
    '{{index .Config.Labels "app.voxelbox.reference"}}',
    container,
  ]);
  if (label.toString().trim() !== digest)
    throw Error("This container is not a Voxelbox test instance.");
};
if (action !== "start") check();
switch (action) {
  case "start": {
    const bytes = readFileSync(args[0]);
    if (createHash("sha256").update(bytes).digest("hex") !== digest)
      throw Error("Expected the official MagicaVoxel 0.99.7.2 Win64 ZIP.");
    const id = run([
      "run",
      "--rm",
      "--detach",
      "--init",
      "--network",
      "none",
      "--read-only",
      "--label",
      "app.voxelbox.reference=" + digest,
      "--name",
      container,
      "--platform",
      "linux/amd64",
      "--cap-drop",
      "ALL",
      "--security-opt",
      "no-new-privileges",
      "--memory",
      "4g",
      "--cpus",
      "4",
      "--pids-limit",
      "256",
      "--shm-size",
      "128m",
      "--tmpfs",
      "/home/tester:rw,exec,size=2g,uid=1200,gid=1200,mode=700",
      "--tmpfs",
      "/tmp:rw,exec,size=384m,mode=1777",
      "voxelbox-reference:bookworm",
      "Xvfb",
      ":99",
      "-nolisten",
      "tcp",
      "-noreset",
      "-screen",
      "0",
      "1440x900x24",
      "+extension",
      "GLX",
    ]);
    console.log("Started", id.toString().trim().slice(0, 12));
    await delay(550);
    console.log(script("glxinfo -B").toString().trim());
    input("mv.zip", bytes);
    script("unzip -q mv.zip");
    for (const file of ["Beacon", "Harbor"]) {
      const data = readFileSync(new URL("../../out/" + file + ".vox", import.meta.url));
      input(folder + "/vox/" + file + ".vox", data);
    }
    console.log(script('WINEDLLOVERRIDES="mscoree,mshtml=" wineboot --init').toString());
    break;
  }
  case "open": {
    const file = args[0] ?? "Harbor";
    if (!/^[A-Za-z0-9_-]+$/.test(file)) throw Error("Invalid test model name.");
    run([
      "exec",
      "-d",
      "-w",
      "/home/tester/" + folder,
      container,
      "sh",
      "-ec",
      'WINEDLLOVERRIDES="mscoree,mshtml=" WINEDEBUG=err+all wine MagicaVoxel.exe "$1" > /tmp/program.log 2>&1',
      "start",
      "Z:\\home\\tester\\" + folder + "\\vox\\" + file + ".vox",
    ]);
    break;
  }
  case "status": {
    console.log(
      script("xwininfo -root -tree | head -28; tail -24 /tmp/program.log || true").toString(),
    );
    break;
  }
  case "screenshot": {
    const image = script("scrot -o -z /tmp/screen.png && cat /tmp/screen.png");
    if (image.toString("ascii", 1, 4) !== "PNG") throw Error("No screenshot.");
    writeFileSync(args[0], image);
    break;
  }
  case "key": {
    exec(["xdotool", "key", "--clearmodifiers", ...args]);
    break;
  }
  case "open-name":
  case "load": {
    const file = args[0];
    if (!/^[A-Za-z0-9_-]+\.vox$/.test(file)) throw Error("Invalid document name.");
    if (action === "load") {
      exec(["xdotool", "key", "--clearmodifiers", "--delay", "150", "ctrl+o"]);
      await delay(1000);
    }
    exec(["xdotool", "type", "--delay", "60", "--", file]);
    exec(["xdotool", "key", "Return"]);
    await delay(3200);
    break;
  }
  case "saveas":
  case "filename": {
    const file = args[0];
    if (!/^[A-Za-z0-9_-]+\.vox$/.test(file)) throw Error("Invalid document name.");
    const name = folder + "/vox/" + file;
    exec(["test", "!", "-e", name]);
    if (action === "saveas") {
      exec(["xdotool", "key", "--clearmodifiers", "--delay", "150", "ctrl+shift+s"]);
      await delay(1000);
    }
    exec(["xdotool", "type", "--delay", "60", "--", file]);
    exec(["xdotool", "key", "Return"]);
    for (let i = 0; i < 20; i++) {
      await delay(300);
      if (script("test -s " + name + " && echo ok || true").length) break;
    }
    exec(["test", "-s", name]);
    await delay(300);
    break;
  }
  case "command-camera":
  case "command": {
    exec(["xdotool", "mousemove", "448", action === "command-camera" ? "480" : "578", "click", "1"]);
    await delay(400);
    exec(["xdotool", "type", "--delay", "85", "--", args.join(" ")]);
    exec(["xdotool", "key", "Return"]);
    break;
  }
  case "drag": {
    const [x, y, u, v, modifier] = args;
    if (
      ![x, y, u, v].every((n) => /^\d{1,4}$/.test(n)) ||
      ![undefined, "Shift_L", "Control_L", "Alt_L", "Control_L+Shift_L", "Shift_L+Alt_L"].includes(
        modifier,
      )
    )
      throw Error("Expected start, end and an optional editing modifier");
    const keys = modifier?.split("+") ?? [];
    const mouse = (...steps) => exec(["xdotool", ...steps]);
    mouse("mousemove", x, y, "sleep", "0.18");
    try {
      for (const key of keys) mouse("keydown", key);
      const steps = [];
      for (let i = 1; i <= 6; i++)
        steps.push(
          "mousemove",
          String(Math.round(+x + ((u - x) * i) / 6)),
          String(Math.round(+y + ((v - y) * i) / 6)),
          "sleep",
          "0.075",
        );
      mouse("mousedown", "1", "sleep", "0.15", ...steps, "sleep", "0.18");
    } finally {
      mouse("mouseup", "1", "sleep", "0.2");
      for (const key of keys.reverse()) mouse("keyup", key);
    }
    await delay(350);
    break;
  }
  case "pointer":
    if (!args.every((arg) => /^(?:mousemove|mousedown|mouseup|click|sleep|\d+(?:\.\d+)?)$/.test(arg)))
      throw Error("Invalid mouse action.");
    exec(["xdotool", ...args]);
    break;
  case "put":
    if (!/^[A-Za-z0-9_-]+\.vox$/.test(args[1])) throw Error("Invalid document name.");
    input(folder + "/vox/" + args[1], readFileSync(args[0]));
    break;
  case "component": {
    if (!/^(render|camera|note|arg|mtl)$/.test(args[0])) throw Error("Invalid component");
    const file = "Voxelbox-" + args[0] + ".txt";
    input(folder + "/export/" + file, readFileSync(args[1]));
    break;
  }
  case "export-name": {
    if (!/^[A-Za-z0-9_-]+\.(txt|png|obj|ply|xyz)$/.test(args[0]))
      throw Error("Invalid export filename");
    exec(["test", "!", "-e", folder + "/export/" + args[0]]);
    exec(["xdotool", "key", "--clearmodifiers", "ctrl+a"]);
    exec(["xdotool", "type", "--delay", "60", "--", args[0]]);
    exec(["xdotool", "key", "Return"]);
    for (let i = 0; i < 30; i++) {
      await delay(300);
      if (script("test -s " + folder + "/export/" + args[0] + " && echo ok || true").length) break;
    }
    exec(["test", "-s", folder + "/export/" + args[0]]);
    break;
  }
  case "choose-component": {
    if (!/^(render|camera|note|arg|mtl)$/.test(args[0])) throw Error("Invalid component");
    const file = "Voxelbox-" + args[0] + ".txt";
    exec(["xdotool", "type", "--delay", "15", "--", file]);
    exec(["xdotool", "key", "Return"]);
    await delay(3000);
    break;
  }
  case "get": {
    if (!/^(vox|export|cache)\/[A-Za-z0-9_. -]+\.(vox|txt|png|obj|mtl|ply|xyz)$/.test(args[0]))
      throw Error("Expected a reference output file.");
    // Wine can publish a filename before finishing a large write. Wait for
    // the terminal PNG chunk or the complete declared VOX payload.
    let complete = false;
    for (let attempt = 0; attempt < 30; attempt++) {
      const data = exec(["cat", folder + "/" + args[0]]);
      complete = args[0].endsWith(".png")
        ? data.subarray(-8).toString("hex") === "49454e44ae426082"
        : args[0].endsWith(".vox")
          ? data.length >= 20 && data.readUInt32LE(16) + data.readUInt32LE(12) + 20 === data.length
          : data.length > 0;
      if (complete) {
        writeFileSync(args[1], data);
        break;
      }
      await delay(300);
    }
    if (!complete) throw Error("The reference output is incomplete.");
    break;
  }
  case "files":
    console.log(script("cd " + folder + "; ls -lt export vox cache | head -55").toString());
    break;
  case "stop":
    run(["stop", "--time", "3", container]);
    break;
  default:
    throw Error(
      "Expected start, open, screenshot, status, key, pointer, command, get, put, files or stop.",
    );
}
