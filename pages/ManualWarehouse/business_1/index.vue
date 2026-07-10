<template>
  <view class="index">
    <!-- 搜索框 -->
    <div class="search">
      <u-input
        v-model="order"
        placeholder="请输入或扫描入库单号"
        prefixIcon="search"
        prefixIconStyle="font-size: 24px;"
        border="surround"
        clearable
        @confirm="fetchOrderList(false)">
        <template slot="suffix">
          <u-button
            text="查询"
            @click="fetchOrderList(false)"
            type="primary"
            :disabled="!order.trim() || searchLoading">
          </u-button>
        </template>
      </u-input>
    </div>
    <!-- 无数据提示 -->
    <div v-if="orders.length === 0" class="empty">暂无入库单数据</div>
    <!-- 订单列表 -->
    <div v-for="item in orders" :key="item.order" class="card" @click="goDetail(item)">
      <div class="row">
        <div>入库单号：</div>
        <div>{{ item.order }}</div>
        <div class="state">{{ item.number }} / {{ item.totalNumber }}</div>
      </div>
      <div class="row">
        <div>所在工厂：</div>
        <div>{{ item.factory | factoryName }}</div>
      </div>
    </div>
    <u-toast ref="uToast"></u-toast>
  </view>
</template>

<script>
import { request } from '@/net/request'
import ipConfig from '@/net/ipConfig'

const API_URL = {
  findTypeDocumentInfo: 'pdaData/findTypeDocumentInfo',
}
import { showToast, showLoading, pageScrollToZero } from '@/utils/index'
export default {
  name: 'InboundOrderList',
  data() {
    return {
      orders: [],
      order: '',
      baseIp: ipConfig.getIP(),
      isReady: false,
      searchLoading: false,
    }
  },
  onShow() {
    uni.$off('scancodedate')
    uni.$on('scancodedate', data => {
      const value = data.code.trim() || ''
      if (!value) return this.showToastLong('扫码内容为空', 'error')
      if (value === this.order) return this.showToastLong('请勿重复扫入', 'error')
      this.order = value
      this.fetchOrderList(false)
    })
    if (this.isReady) {
      pageScrollToZero()
      this.order = ''
      this.fetchOrderList(false)
    }
  },
  mounted() {
    this.isReady = true
    this.fetchOrderList(false)
  },
  onHide() {
    uni.$off('scancodedate')
  },
  onPullDownRefresh() {
    this.order = ''
    this.fetchOrderList(true)
  },
  onUnload() {
    uni.$off('scancodedate')
  },
  methods: {
    showToastLong(message, type = 'warning') {
      this.$refs.uToast.show({
        message,
        type: type,
      })
    },
    async fetchOrderList(isRefresh = false) {
      if (this.searchLoading) return
      this.searchLoading = true
      if (!isRefresh) showLoading('查询中...')
      try {
        const res = await request({
          url: API_URL.findTypeDocumentInfo,
          ip: this.baseIp,
          data: JSON.stringify({
            type: 'B',
            order: this.order,
          }),
        })

        const { code, data, message } = res.data
        if (code == 200) {
          this.orders = data || []
          if (isRefresh) {
            this.showToastLong(message || '刷新成功', 'success')
          } else if (this.orders.length === 0) {
            this.showToastLong('未查询到相关入库单')
          }
        } else {
          this.orders = []
          this.showToastLong(message || '查询失败，请重试')
        }
      } catch (error) {
        this.orders = []
        this.showToastLong(error.errMsg || '请求失败', 'error')
      } finally {
        uni.hideLoading()
        if (isRefresh) uni.stopPullDownRefresh()
        setTimeout(() => {
          this.searchLoading = false
        }, 800)
      }
    },
    goDetail(info) {
      if (this.searchLoading) return
      if (!info.order) {
        showToast('订单信息异常，无法跳转')
        return
      }
      const { order, number, totalNumber } = info
      uni.navigateTo({
        url: `/pages/ManualWarehouse/business_1/list?order=${encodeURIComponent(order)}&number=${number}&totalNumber=${totalNumber}`,
      })
    },
  },
}
</script>

<style scoped lang="scss">
.index {
  position: relative;
  background-color: #ddd;
  box-sizing: border-box;
  padding-top: 112rpx;
}
</style>
