<template>
  <view class="content">
    <u-notify ref="uNotify"></u-notify>
    <view class="icon">
      <u--image src="../../static/icon/logo.png" width="488rpx" height="58rpx"></u--image>
    </view>
    <div class="title">智能仓储管理系统</div>
    <view class="info">
      <u-input
        placeholder="IP"
        v-model="ip"
        clearable
        style="margin-bottom: 54rpx"
        prefixIcon="wifi"
        prefixIconStyle="font-size:64rpx;color:#00492D"
        @confirm="confirmIp"
        @blur="onIpBlur">
        <template slot="suffix">
          <u-button
            text="提交IP"
            type="primary"
            @click="confirmIp"
            style="margin-right: 24px"
            :disabled="!ip.trim()"></u-button>
        </template>
      </u-input>
      <u-input
        placeholder="请先提交IP再输入账号"
        v-model="account"
        clearable
        style="margin-bottom: 54rpx"
        prefixIcon="account-fill"
        @confirm="focusPasswordField"
        prefixIconStyle="font-size:64rpx;color:#00492D"
        :disabled="!ipReady">
      </u-input>
      <u-input
        placeholder="密码"
        clearable
        type="password"
        v-model="password"
        prefixIcon="lock-fill"
        @confirm="login"
        prefixIconStyle="font-size:64rpx;color:#00492D"
        :focus="focusPassword"
        @blur="focusPassword = false"
        :disabled="!ipReady">
      </u-input>
      <u-button
        class="loginBtn"
        text="登录"
        @click="login"
        :disabled="!ipReady || !account.trim() || !password.trim() || loading"
        type="primary"></u-button>
    </view>
    <div class="bottom">PDA 版本：{{ pdaVersion }}</div>
  </view>
</template>

<script>
import { request } from '@/net/request.js'
import ipConfig from '@/net/ipConfig'

function isLoginSuccessCode(code) {
  return code === 200 || code === '200'
}

const NOTIFY_CONFIG = {
  top: 20,
  color: '#fff',
  duration: 1000,
  fontSize: 16,
  safeAreaInsetTop: true,
}
const BASE_URL = {
  login: 'pda/login',
}

export default {
  data() {
    return {
      pdaVersion: 'PDA_V2.1.6',
      ip: '10.23.252.144',
      /** 与本地存储一致的服务端地址，用于判断当前输入是否已提交 */
      savedIp: '',
      account: '',
      password: '',
      loading: false,
      focusPassword: false,
    }
  },
  computed: {
    ipReady() {
      const t = this.ip.trim()
      return !!t && t === this.savedIp
    },
  },
  created() {
    this.hydrateIpFromStorage()
  },
  methods: {
    showGlobalLoading() {
      uni.showLoading({
        title: '登录中',
        mask: true,
      })
    },
    hideGlobalLoading() {
      uni.hideLoading()
    },
    hydrateIpFromStorage() {
      const saved = ipConfig.getIP() || ''
      this.savedIp = saved
      if (saved) {
        this.ip = saved
      }
    },
    showNotify(type, message) {
      this.$refs.uNotify.show({
        ...NOTIFY_CONFIG,
        type,
        message,
      })
    },
    focusPasswordField() {
      this.focusPassword = true
    },
    login() {
      // const ac = this.account.trim()
      // ipConfig.setAccount(ac)
      // ipConfig.setType('1')
      // uni.redirectTo({
      //   url: '/pages/index/index',
      // })
      // return
      if (!this.ipReady) {
        this.showNotify('error', '请先提交有效的服务器IP')
        return
      }
      const account = this.account.trim()
      const password = this.password.trim()
      if (!account || !password) {
        this.showNotify('error', '账号密码不能为空')
        return
      }
      const serverIp = this.ip.trim()
      if (this.loading) return

      this.loading = true
      this.showGlobalLoading()

      ipConfig.setIP(serverIp)
      this.savedIp = serverIp

      const data = {
        account,
        pwd: password,
      }
      request({
        url: BASE_URL.login,
        data: JSON.stringify(data),
        ip: serverIp,
      })
        .then(res => {
          if (isLoginSuccessCode(res.data && res.data.code)) {
            const { type } = res.data.data
            ipConfig.setAccount(account)
            ipConfig.setType(type)
            uni.redirectTo({
              url: '/pages/index/index',
            })
          } else {
            this.showNotify('error', res.data.message || '登录失败,请检查账号密码')
          }
        })
        .catch(error => {
          this.showNotify('error', error.errMsg || '网络异常,请检查IP是否正确或服务器是否可用')
        })
        .finally(() => {
          this.loading = false
          this.hideGlobalLoading()
        })
    },
    confirmIp() {
      const value = this.ip.trim()
      if (!value) {
        this.showNotify('error', '请先输入服务器IP')
        return
      }
      ipConfig.setIP(value)
      this.savedIp = value
      this.showNotify('success', 'IP提交成功，可继续登录')
    },
    onIpBlur() {
      const current = this.ip.trim()
      if (current === this.savedIp) return

      if (!current) {
        this.showNotify('warning', 'IP不能为空，已保留原配置')
        this.ip = this.savedIp
        return
      }
      ipConfig.setIP(current)
      this.savedIp = current
      this.showNotify('success', 'IP已自动保存')
    },
  },
  onBackPress(options) {
    if (options.from == 'backbutton') {
      return true
    }
    if (options.from == 'navigateBack') {
      return false
    }
  },
  onUnload() {
    this.hideGlobalLoading()
  },
}
</script>

<style lang="scss" scoped>
.content {
  position: relative;
  width: 100%;
  height: 100vh;
  box-sizing: border-box;
  padding-left: 50rpx;
  padding-right: 50rpx;
  overflow: hidden;
  box-sizing: border-box;

  .icon {
    position: relative;
    margin-top: 96px;
    display: flex;
    flex-direction: row;
    justify-content: center;
    box-sizing: border-box;
  }

  .title {
    height: 72rpx;
    line-height: 72rpx;
    font-family: Poppins-Medium;
    font-size: 48rpx;
    font-weight: 600;
    text-align: center;
    letter-spacing: 0px;
    color: $uni-color-primary;
    letter-spacing: 2rpx;
  }

  .info {
    position: relative;
    box-sizing: border-box;
    margin-top: 64rpx;

    .u-input {
      background-color: white;
      height: 96rpx;
    }

    .loginBtn {
      margin-top: 64rpx;
      text-align: center;
      border-radius: 200rpx;
      height: 100rpx;
      line-height: 100rpx;
      font-family: Poppins-SemiBold;
      letter-spacing: 12rpx;
      font-weight: 600;
      color: #ffffff;
    }
  }

  .bottom {
    position: absolute;
    width: calc(100% - 100rpx);
    box-sizing: border-box;
    bottom: 12rpx;
    height: 56rpx;
    line-height: 56rpx;
    text-align: center;
    font-size: 28rpx;
    color: #999;
  }
}
</style>
