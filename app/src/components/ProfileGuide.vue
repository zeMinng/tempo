<template>
  <view class="profile-guide">
    <wd-popup
      :model-value="modelValue"
      position="bottom"
      round
      :z-index="1200"
      @update:model-value="onPopupToggle"
    >
      <view class="guide">
        <view class="guide-grabber" />

        <view class="guide-head">
          <view class="guide-head-text">
            <text class="guide-title">完善资料</text>
            <text class="guide-sub">微信不会给我们昵称和头像，起个名字，别人才能认出你</text>
          </view>
          <view class="guide-close" @click="close()">
            <wd-icon name="close" size="13px" />
          </view>
        </view>

        <!-- 头像：图片自己画，透明按钮铺在上面只负责唤起微信选头像 -->
        <view class="guide-avatar-wrap">
          <view class="guide-avatar" :class="{ 'is-filled': avatar && !avatarBroken }">
            <image
              v-if="avatar && !avatarBroken"
              class="guide-avatar-img"
              :src="avatar"
              mode="aspectFill"
              @error="avatarBroken = true"
            />
            <text v-else-if="avatarBroken" class="guide-avatar-mark">时</text>
            <text v-else class="guide-avatar-mark is-placeholder">时</text>
            <text v-if="uploading" class="guide-avatar-loading">上传中</text>
            <wd-button
              custom-class="guide-avatar-trigger"
              :custom-style="avatarTriggerStyle"
              open-type="chooseAvatar"
              @chooseavatar="onChooseAvatar"
            />
          </view>
          <view v-if="!avatar || avatarBroken" class="guide-avatar-badge">
            <text class="guide-avatar-badge-plus">+</text>
          </view>
          <text class="guide-avatar-hint">{{ avatarHint }}</text>
        </view>

        <view class="guide-field">
          <view class="guide-field-head">
            <text class="guide-label">昵称</text>
            <text class="guide-count">{{ nickname.length }}/20</text>
          </view>
          <wd-input
            custom-class="guide-input"
            v-model="nickname"
            type="nickname"
            placeholder="比如：阿豆"
            :maxlength="20"
            clearable
          />
          <text class="guide-note">之后在「我的」里随时能改，头像换不换都行</text>
        </view>

        <view class="guide-foot">
          <wd-button type="primary" size="large" block :loading="saving" @click="save">
            保存
          </wd-button>
          <view class="guide-skip" @click="close()">
            <text>以后再说</text>
          </view>
        </view>
      </view>
    </wd-popup>

    <wd-toast selector="profileGuide" />
  </view>
</template>

<script setup lang="ts">
import { useToast } from '@wot-ui/ui'
import { computed, ref, watch } from 'vue'

import { updateProfile } from '@/api/auth'
import { uploadImage } from '@/api/upload'
import { useUserStore } from '@/store/modules/user'
import { isDefaultNickname } from '@/utils/profile-guide'

const props = defineProps<{
  /** 由页面决定何时弹，组件不自己判断时机 */
  modelValue: boolean
}>()

const emit = defineEmits<{
  'update:modelValue': [boolean]
}>()

const userStore = useUserStore()
const toast = useToast('profileGuide')

/** 透明热区用内联样式，省得和 wd-button 自带的尺寸背景打架 */
const avatarTriggerStyle =
  'position:absolute;top:0;left:0;width:100%;height:100%;min-height:0;padding:0;border:none;background:transparent;opacity:0;z-index:2;'

const nickname = ref('')
const avatar = ref('')
/** 头像加载失败时不装死，退回「时」字标记，和「我的」页一致 */
const avatarBroken = ref(false)
const uploading = ref(false)
const saving = ref(false)

/** 每次打开都从登录态重新取草稿；占位昵称不预填，否则用户会直接存成「微信用户」 */
watch(
  () => props.modelValue,
  (visible) => {
    if (!visible) return
    nickname.value = isDefaultNickname(userStore.nickname) ? '' : userStore.nickname
    avatar.value = userStore.avatar
    avatarBroken.value = false
  },
)

const avatarHint = computed(() => {
  if (avatarBroken.value) return '头像没加载出来，点一下重新选'
  return avatar.value ? '已选好，点头像还能换' : '头像可选，点一下用微信头像'
})

async function onChooseAvatar(event: { detail?: { avatarUrl?: string } }) {
  const path = event?.detail?.avatarUrl
  if (!path || uploading.value) return
  uploading.value = true
  try {
    avatar.value = await uploadImage(path)
    avatarBroken.value = false
  } catch {
    toast.error('头像上传失败，请重试')
  } finally {
    uploading.value = false
  }
}

async function save() {
  const trimmed = nickname.value.trim()
  const patch: { nickname?: string; avatar?: string } = {}
  if (trimmed && !isDefaultNickname(trimmed) && trimmed !== userStore.nickname) {
    patch.nickname = trimmed
  }
  if (avatar.value && !avatarBroken.value && avatar.value !== userStore.avatar) {
    patch.avatar = avatar.value
  }

  if (!patch.nickname && !patch.avatar) {
    if (!trimmed) {
      toast.error('先填个昵称吧')
      return
    }
    // 什么都没改，等同于跳过
    close()
    return
  }

  saving.value = true
  try {
    userStore.setProfile(await updateProfile(patch))
    toast.success('已保存')
    close()
  } catch {
    toast.error('保存失败，请重试')
  } finally {
    saving.value = false
  }
}

/** 保存、跳过、点遮罩都只是关掉：跳过不落库，下次登录资料还不全就再问一次 */
function close() {
  emit('update:modelValue', false)
}

function onPopupToggle(visible: boolean) {
  if (visible) {
    emit('update:modelValue', true)
    return
  }
  close()
}
</script>

<style lang="scss" scoped>
/* 底部留白只在这里算一次：popup 不启用 safe-area-inset-bottom，避免两层叠加 */
.guide {
  padding: 0 40rpx calc(28rpx + env(safe-area-inset-bottom));
}

/* 顶部抓手条：告诉用户这是一层可以拖走的底部弹层 */
.guide-grabber {
  width: 72rpx;
  height: 8rpx;
  margin: 16rpx auto 0;
  border-radius: 4rpx;
  background: $tempo-line2;
}

.guide-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 24rpx;
  margin-top: 32rpx;
}

.guide-head-text {
  display: flex;
  flex-direction: column;
  gap: 10rpx;
}

.guide-title {
  font-size: 38rpx;
  font-weight: 600;
  letter-spacing: -0.8rpx;
  line-height: 1.3;
  color: $tempo-ink;
}

.guide-sub {
  font-size: 25rpx;
  line-height: 1.55;
  color: $tempo-ink3;
}

/* 关闭区按 56rpx 触达走，浅灰底让它自己成一个圆按钮 */
.guide-close {
  display: flex;
  flex: 0 0 auto;
  align-items: center;
  justify-content: center;
  width: 56rpx;
  height: 56rpx;
  margin-top: -4rpx;
  border-radius: 50%;
  color: $tempo-ink3;
  background: $tempo-fill;

  &:active {
    background: $tempo-fill2;
  }
}

/* ── 头像：居中一张，右下角挂个「+」徽标说明可换 ── */
.guide-avatar-wrap {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 18rpx;
  margin-top: 40rpx;
}

.guide-avatar {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 176rpx;
  height: 176rpx;
  border-radius: 50%;
  border: 2rpx dashed $tempo-line2;
  background: $tempo-fill;
  overflow: hidden;

  /* 选了图就只剩图片，虚线框退场 */
  &.is-filled {
    border-color: transparent;
    background: $tempo-panel;
  }
}

.guide-avatar-img {
  width: 100%;
  height: 100%;
  border-radius: 50%;
}

.guide-avatar-mark {
  font-size: 64rpx;
  font-weight: 600;
  line-height: 1;
  color: $tempo-ink3;

  &.is-placeholder {
    opacity: 0.45;
  }
}

.guide-avatar-loading {
  position: absolute;
  top: 0;
  right: 0;
  bottom: 0;
  left: 0;
  z-index: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 22rpx;
  color: $tempo-ink2;
  background: rgba(255, 255, 255, 0.82);
}

.guide-avatar-badge {
  position: absolute;
  top: 118rpx;
  left: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 48rpx;
  height: 48rpx;
  margin-left: 40rpx;
  border-radius: 50%;
  border: 4rpx solid $tempo-panel;
  background: $tempo-blue;
}

.guide-avatar-badge-plus {
  font-size: 28rpx;
  font-weight: 500;
  line-height: 1;
  color: $tempo-panel;
}

.guide-avatar-hint {
  font-size: 24rpx;
  line-height: 1.4;
  color: $tempo-ink3;
}

/* ── 昵称：标题行带字数，输入框走浅填充 ── */
.guide-field {
  display: flex;
  flex-direction: column;
  gap: 12rpx;
  margin-top: 40rpx;
}

.guide-field-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
}

.guide-label {
  font-size: 26rpx;
  font-weight: 500;
  line-height: 1.4;
  color: $tempo-ink2;
}

.guide-count {
  font-size: 22rpx;
  line-height: 1.4;
  color: $tempo-ink3;
}

.guide-note {
  font-size: 22rpx;
  line-height: 1.5;
  color: $tempo-ink3;
}

/* ── 底部动作：主按钮通栏，跳过降级成一行文字 ── */
.guide-foot {
  display: flex;
  flex-direction: column;
  gap: 4rpx;
  margin-top: 44rpx;
}

.guide-skip {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 84rpx;
  font-size: 28rpx;
  color: $tempo-ink2;

  &:active {
    opacity: 0.6;
  }
}
</style>

<style lang="scss">
/* 昵称框走浅填充，输入区不画边框，和弹层底色分开 */
.guide-input {
  --wot-input-bg: #{$tempo-fill};
  --wot-input-padding: 22rpx 24rpx;
}
</style>
