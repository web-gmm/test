<template>
  <div>
    <view class="index">
      <div class="search">
        <u-input
          v-model.trim="order"
          placeholder="请输入或扫描退料单号"
          prefixIcon="search"
          prefixIconStyle="font-size: 24px;"
          border="surround"
          clearable
          @confirm="getData(false)">
          <template slot="suffix">
            <u-button text="查询" type="primary" @click="getData(false)" :disabled="searchLoading || !order.trim()">
            </u-button>
          </template>
        </u-input>
      </div>
      <div v-if="orders.length == 0" class="empty">暂无数据</div>
      <div v-for="item in orders" :key="item.order" class="card" @click="goDetail(item)">
        <div class="row">
          <div>退料单号：</div>
          <div>{{ item.order }}</div>
          <div class="state">{{ item.number }} / {{ item.totalNumber }}</div>
        </div>
        <div class="row">
          <div>所在工厂：</div>
          <div>{{ item.factory | factoryName }}</div>
        </div>
        <div class="row">
          状态：
          <u-tag
            text="正常"
            borderColor="transparent"
            style="font-weight: 700"
            v-if="item.state == 'Y'"
            shape="circle"></u-tag>
          <u-tag
            text="关闭"
            type="error"
            borderColor="transparent"
            style="font-weight: 700"
            v-else
            shape="circle"></u-tag>
        </div>
      </div>
    </view>
    <u-toast ref="uToast"></u-toast>
  </div>
</template>

<script>
import { request } from '@/net/request'
import ipConfig from '@/net/ipConfig'
const API_URL = {
  findTypeDocumentInfo: 'pdaData/findTypeDocumentInfo',
}
import { showLoading, hideLoading, pageScrollToZero } from '@/utils/index'
export default {
  data() {
    return {
      ip: ipConfig.getIP(),
      orders: [],
      order: '',
      isReady: false,
      searchLoading: false,
    }
  },
  onShow() {
    uni.$on('scancodedate', data => {
      let value = data.code.trim()
      this.order = value
      if (!value) return this.showToastLong('扫码内容无效', 'error')
      this.getData(false)
    })
    if (this.isReady) {
      pageScrollToZero()
      this.order = ''
      this.getData(false)
    }
  },
  mounted() {
    this.isReady = true
    this.getData(false)
  },
  onHide() {
    uni.$off('scancodedate')
  },
  onUnload() {
    uni.$off('scancodedate')
  },
  onPullDownRefresh() {
    this.order = ''
    this.getData(true)
  },
  methods: {
    showToastLong(message, type = 'warning') {
      this.$refs.uToast.show({
        message,
        type: type,
      })
    },
    async getData(isRefresh = false) {
      if (this.searchLoading) return
      this.searchLoading = true
      if (!isRefresh) showLoading()
      try {
        const res = await request({
          url: API_URL.findTypeDocumentInfo,
          ip: this.ip,
          data: JSON.stringify({
            type: 'A',
            order: this.order,
          }),
        })
        let { code, data, message } = res.data
        if (code == 200) {
          this.orders = data
          if (isRefresh) this.showToastLong(message || '刷新成功', 'success')
        } else {
          this.orders = []
          this.showToastLong(message || '请求失败', 'error')
        }
      } catch (err) {
        this.orders = []
        this.showToastLong(err.errMsg || '请求失败', 'error')
      } finally {
        hideLoading()
        if (isRefresh) {
          uni.stopPullDownRefresh()
        }
        setTimeout(() => {
          this.searchLoading = false
        }, 1000)
      }
    },
    goDetail(info) {
      if (this.searchLoading) return
      let { order, number, totalNumber } = info
      uni.navigateTo({
        url: `/pages/ManualWarehouse/business_2/list?order=${order}&number=${number}&totalNumber=${totalNumber}`,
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
  width: 100%;

  .state {
    position: absolute;
    right: 0;
    color: red;
  }
}
</style>
