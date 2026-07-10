export const request = config => {
  return new Promise((resolve, reject) => {
    uni.request({
      // url: `http://${config.ip}:8000/${config.url}`,
      url: `http://${config.ip}:8099/gj/${config.url}`,
      // url: `http://${config.ip}/gj/${config.url}`,
      method: config.method || 'POST',
      data: config.data,
      success: res => {
        resolve(res)
      },
      fail: err => {
        reject(err)
      },
    })
  })
}
