#!/usr/bin/env bash
# Cài ffmpeg, phông chữ, bộ vẽ Mesa cho máy dựng anime.
# Gói tải về được cất ở ~/deb (actions/cache) để các máy sau khỏi tải lại. Mọi bước đều có giờ giới hạn, vì kho Ubuntu đôi khi treo hàng chục phút.
GOI="ffmpeg fonts-noto-cjk mesa-vulkan-drivers libegl1 libgles2 libegl-mesa0 libgl1-mesa-dri"
du_goi() { command -v ffmpeg >/dev/null && ls /usr/share/vulkan/icd.d/lvp_icd*.json >/dev/null 2>&1 && fc-list 2>/dev/null | grep -qi "noto sans cjk"; }
export DEBIAN_FRONTEND=noninteractive; T0=$SECONDS; mkdir -p ~/deb/partial
if ls ~/deb/*.deb >/dev/null 2>&1; then
  sudo timeout -k 5 120 dpkg -i ~/deb/*.deb >/dev/null 2>&1
  if du_goi; then echo "Cài từ gói cất sẵn: $((SECONDS - T0)) giây"; exit 0; fi
  echo "Gói cất sẵn không dùng được, tải mới"
fi
O="-o Acquire::http::Timeout=15 -o Acquire::https::Timeout=15 -o Acquire::Retries=2 -o DPkg::Lock::Timeout=30"
for lan in 1 2 3 4; do
  # lần chẵn: đổi sang kho chính của Ubuntu
  if [ $((lan % 2)) = 0 ]; then sudo sed -i 's#azure\.archive\.ubuntu\.com#archive.ubuntu.com#g' /etc/apt/apt-mirrors.txt /etc/apt/sources.list /etc/apt/sources.list.d/* 2>/dev/null; fi
  sudo timeout -k 5 60 apt-get update -qq $O
  sudo timeout -k 5 150 apt-get install -y -qq --no-install-recommends $O -o Dir::Cache::Archives="$HOME/deb" -o APT::Keep-Downloaded-Packages=true $GOI >/dev/null
  sudo timeout -k 5 60 dpkg --configure -a >/dev/null 2>&1
  if du_goi; then sudo chown -R "$(id -u)" ~/deb; rm -rf ~/deb/partial ~/deb/lock; echo "Tải và cài: $((SECONDS - T0)) giây (lần $lan)"; exit 0; fi
  echo "Lần $lan chưa được, thử lại"
done
exit 1
