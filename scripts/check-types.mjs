import { API, TypeFlags } from "typescript/sync";
import { SyntaxKind as K } from "typescript/ast";
import { resolve, relative } from "node:path";
import { readdirSync } from "node:fs";

// tsc --strict catches implicit parameters, but not a variable that acquires
// the type of JSON.parse, an untyped collection, or an explicit escape hatch.
const root = resolve("src");
const files = readdirSync(root, { recursive: true }).filter((file) => /\.tsx?$/.test(file));
const api = new API();
const problems = [];
let checked = 0,
  expressions = 0;
try {
  const first = resolve(root, files[0]);
  const snapshot = api.createSnapshot({ openFiles: [first] });
  const project = snapshot.getDefaultProjectForFile(first);
  if (!project?.configFileName || project.configFileName !== resolve("tsconfig.json"))
    throw Error("Expected this project's tsconfig.json");
  const { checker, program } = project;
  const declarations = new Set([
    K.VariableDeclaration,
    K.BindingElement,
    K.Parameter,
    K.PropertyDeclaration,
    K.FunctionDeclaration,
    K.MethodDeclaration,
    K.GetAccessor,
    K.PropertySignature,
    K.MethodSignature,
  ]);
  const operations = new Set([
    K.PropertyAccessExpression,
    K.ElementAccessExpression,
    K.CallExpression,
    K.AwaitExpression,
    K.NewExpression,
    K.ConditionalExpression,
    K.BinaryExpression,
    K.NonNullExpression,
    K.AsExpression,
    K.TypeAssertionExpression,
    K.PropertyAssignment,
    K.ReturnStatement,
  ]);
  function includesAny(text) {
    // "any" is also the literal label for arbitrary input steps in HTML.
    return /\bany\b/.test(text.replace(/(["'])any\1/g, ""));
  }
  for (const filename of files) {
    const path = resolve(root, filename);
    if (
      process.argv.length > 2 &&
      !process.argv.slice(2).some((prefix) => relative(root, path).startsWith(prefix))
    )
      continue;
    const source = program.getSourceFile(path);
    if (!source) throw Error("Missing from type checking: " + filename);
    const text = source.text,
      locations = [],
      expressionsInFile = [];
    const issue = (offset, reason) =>
      problems.push(filename + ":" + text.slice(0, offset).split("\n").length + " " + reason);
    function visit(node) {
      if (node.kind === K.AnyKeyword) issue(node.pos, "explicit any");
      if (
        node.kind === K.AsExpression &&
        node.expression.kind === K.AsExpression &&
        node.expression.type.kind === K.UnknownKeyword
      )
        issue(node.pos, "double assertion through unknown");
      if (declarations.has(node.kind) && node.name?.kind === K.Identifier) locations.push(node.name);
      if (operations.has(node.kind)) {
        const value =
          node.kind === K.PropertyAssignment
            ? node.initializer
            : node.kind === K.ReturnStatement
              ? node.expression
              : node;
        if (value) expressionsInFile.push(value);
      }
      node.forEachChild(visit);
    }
    for (const match of text.matchAll(/(?:\/\/|\/\*)\s*@ts-(?:ignore|nocheck|expect-error)\b/g))
      issue(match.index, "disabled compiler diagnostic");
    visit(source);
    if (expressionsInFile.length) {
      expressions += expressionsInFile.length;
      const result = checker.getTypeAtLocation(expressionsInFile);
      const inferred = [];
      for (const [i, type] of result.entries()) {
        const node = expressionsInFile[i];
        if (type.flags & TypeFlags.Any)
          issue(node.end, "untyped expression: " + text.slice(node.pos, node.end).trim().slice(0, 80));
        else if (node.kind === K.NewExpression || node.kind === K.CallExpression)
          inferred.push([node, type]);
      }
      if (inferred.length) {
        const labels = api.batch(...inferred.map(([, type]) => checker.typeToString.gen(type)));
        for (const [i, label] of labels.entries())
          if (includesAny(label)) {
            const [node] = inferred[i];
            issue(
              node.end,
              text.slice(node.pos, node.end).trim().slice(0, 65) + " → " + label.slice(0, 120),
            );
          }
      }
    }
    if (!locations.length) continue;
    checked += locations.length;
    const types = checker.getTypeAtLocation(locations);
    const signatures = api.batch(...types.map((type) => checker.typeToString.gen(type)));
    for (const [i, type] of types.entries()) {
      if (type.flags & TypeFlags.Any || includesAny(signatures[i])) {
        const id = locations[i];
        issue(id.end, id.text + " → " + signatures[i].slice(0, 180));
      }
    }
  }
} finally {
  api.close();
}
if (problems.length) {
  console.error(problems.join("\n"));
  process.exitCode = 1;
}
console.log(
  checked +
    " declarations and " +
    expressions +
    " expressions checked, " +
    problems.length +
    " issues.",
);
