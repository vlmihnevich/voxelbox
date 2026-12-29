# Only public Debian packages are part of this image. The reference program
# is supplied by the caller at runtime, never added to an image layer.
FROM debian:bookworm-slim
ENV DEBIAN_FRONTEND=noninteractive
RUN apt-get update && apt-get install -y --no-install-recommends \
    wine64 wine fonts-wine fonts-dejavu-core libgl1-mesa-dri mesa-utils \
    xvfb xauth xdotool x11-utils scrot unzip procps \
    && apt-get clean
RUN useradd -u 1200 -m tester
USER tester
WORKDIR /home/tester
ENV WINEARCH=win64 WINEPREFIX=/home/tester/.wine WINEDEBUG=-all \
    LIBGL_ALWAYS_SOFTWARE=1 GALLIUM_DRIVER=llvmpipe LP_NUM_THREADS=4 \
    DISPLAY=:99
