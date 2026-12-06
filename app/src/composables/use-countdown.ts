import { onUnmounted, ref } from 'vue'

/**
 * 验证码倒计时：封装倒计时秒数、发送态与定时器清理。
 * @param seconds 倒计时秒数，默认 60
 */
export function useCountdown(seconds = 60) {
  const countdown = ref(0)
  const sending = ref(false)
  let timer: ReturnType<typeof setInterval> | undefined = undefined

  function stop() {
    if (timer) {
      clearInterval(timer)
      timer = undefined
    }
  }

  function start() {
    stop()
    countdown.value = seconds
    timer = setInterval(() => {
      if (countdown.value > 0) {
        countdown.value -= 1
      } else {
        stop()
      }
    }, 1000)
  }

  onUnmounted(stop)

  return { countdown, sending, start, stop }
}
