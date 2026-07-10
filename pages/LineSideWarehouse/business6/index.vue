<template>
  <view class="index" :class="{ 'no-scroll': showPopup }">
    <!-- 空数据提示 -->
    <view class="empty" v-if="orders.length === 0">
      <text>暂无空板数据</text>
    </view>

    <div v-for="item in orders" :key="item.id" class="card">
      <div class="row">{{ item.materialName }} / {{ item.materialCode }}</div>
      <div class="row">张数：{{ item.num }}</div>
      <div class="row">货位：{{ item.location }}</div>
      <div class="button">
        <u-button
          type="primary"
          icon="arrow-downward"
          size="small"
          :disabled="initLoading || submitLoading"
          @click="out(item)"
          >出库</u-button
        >
      </div>
    </div>

    <!-- 出库弹窗 -->
    <u-popup :show="showPopup" @close="close" mode="bottom" closeable>
      <view class="submitTip">
        <view class="tip_row">{{ info.materialName }} | {{ info.materialCode }}</view>
        <view class="tip_row">张数：{{ info.num }}</view>
        <view class="tip_row">货位：{{ info.location }}</view>
        <view class="tip_row">
          出库站点：
          <u-input v-model="siteCode" placeholder="请选择" border="surround" disabled />
        </view>
        <view class="tip_row btn-row">
          <u-button type="primary" shape="circle" @click="outEmptyBoard" :disabled="initLoading || submitLoading"
            >确认出库</u-button
          >
        </view>
      </view>
    </u-popup>
    <u-toast ref="uToast"></u-toast>
  </view>
</template>

<script>
import { request } from '@/net/request'
import ipConfig from '@/net/ipConfig'
import { showLoading, hideLoading, togglePullDownRefresh } from '@/utils/index'
// 接口统一管理
const API = {
  LINE_EMPTY_BOARD: 'line/lineEmptyBoardInfo',
  OUT_EMPTY_BOARD: 'line/outEmptyBoard',
}

export default {
  data() {
    return {
      ip: '',
      account: '',
      orders: [],
      showPopup: false,
      info: {},
      siteCode: '4003',
      initLoading: false,
      submitLoading: false,
    }
  },
  onLoad() {
    this.account = ipConfig.getAccount()
    this.ip = ipConfig.getIP()
  },
  mounted() {
    this.loadData() // 页面加载
  },
  onPullDownRefresh() {
    this.loadData(true) // 下拉刷新
  },
  methods: {
    showToastLong(message, type = 'warning') {
      this.$refs.uToast.show({
        message,
        type: type,
      })
    },
    // 统一提示
    showToast(title, icon = 'none') {
      uni.showToast({
        title,
        icon,
      })
    },
    async loadData(isRefresh = false) {
      if (this.initLoading) return
      this.initLoading = true
      if (!isRefresh) showLoading()
      try {
        const res = await request({
          url: API.LINE_EMPTY_BOARD,
          ip: this.ip,
          method: 'GET',
        })
        let { code, data, message } = res.data
        if (code == 200) {
          this.orders = data || []
          if (isRefresh) {
            this.showToastLong(message || '刷新成功', 'success')
          }
        } else {
          this.orders = []
          this.showToastLong(message || '请求失败', 'error')
        }
      } catch (err) {
        this.showToastLong(err.errMsg || '请求失败', 'error')
      } finally {
        hideLoading()
        if (isRefresh) uni.stopPullDownRefresh()
        setTimeout(() => {
          this.initLoading = false
        }, 500)
      }
    },
    // 打开出库弹窗
    out(info) {
      if (this.initLoading || this.submitLoading) return
      togglePullDownRefresh(false)
      this.info = info
      this.showPopup = true
    },

    // 确认出库
    async outEmptyBoard() {
      const params = {
        account: this.account,
        siteCode: this.siteCode,
        location: this.info.location,
        barcode: this.info.barcode,
      }
      if (this.submitLoading) return
      this.submitLoading = true
      showLoading('出库中...')
      try {
        const res = await request({
          url: API.OUT_EMPTY_BOARD,
          ip: this.ip,
          data: JSON.stringify(params),
        })
        const { code, message } = res.data
        if (code == 200) {
          await this.loadData()
          this.showPopup = false
          this.showToastLong(message || '出库成功', 'success')
          togglePullDownRefresh(true)
        } else {
          this.showToastLong(message || '请求失败', 'error')
        }
      } catch (err) {
        this.showToastLong(err.errMsg || '出库失败', 'error')
      } finally {
        hideLoading()
        setTimeout(() => {
          this.submitLoading = false
        }, 500)
      }
    },
    close() {
      this.showPopup = false
      togglePullDownRefresh(true)
    },
  },
}
</script>

<style scoped lang="scss">
.index {
  position: relative;
  box-sizing: border-box;
  width: 100%;
}

.empty {
  text-align: center;
  padding: 100rpx 0;
  color: #999;
  font-size: 28rpx;
}

.button {
  position: absolute;
  right: 24rpx;
  top: 50%;
  transform: translateY(-50%);
}
</style>
