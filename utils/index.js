export function showToast(message, icon = "None") {
  uni.showToast({
    title: message,
    icon: icon,
  });
}
export function showLoading(title = "加载中") {
  uni.showLoading({
    title,
    mask: true,
  });
}
export function hideLoading() {
  uni.hideLoading();
}
export function togglePullDownRefresh(flag) {
  const pages = getCurrentPages();
  const page = pages[pages.length - 1];
  const currentWebview = page.$getAppWebview();
  currentWebview.setStyle({
    pullToRefresh: {
      support: flag,
      style: plus.os.name === "Android" ? "circle" : "default",
    },
  });
}
export function pageScrollToZero() {
  uni.pageScrollTo({
    scrollTop: 0,
    duration: 0,
  });
}
