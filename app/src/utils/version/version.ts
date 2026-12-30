/**
 * 小程序版本更新：微信下载完新包后只在下次冷启动应用，
 * 这里在下载完成时提示用户重启，让新版本当轮就生效。
 * 非微信端是空实现，调用处不必再写条件编译。
 */
export function checkMiniProgramUpdate() {
  // #ifdef MP-WEIXIN
  const manager = uni.getUpdateManager()
  manager.onUpdateReady(() => {
    uni.showModal({
      title: '发现新版本',
      content: '新版本已准备好，重启后生效',
      cancelText: '稍后',
      success: ({ confirm }) => {
        if (confirm) manager.applyUpdate()
      },
    })
  })
  // #endif
}
