<template>
  <view>
    <view class="index">
      <div class="search">
        <u-input
          v-model="searchQuery"
          placeholder="请输入或者扫描单号"
          prefixIcon="search"
          prefixIconStyle="font-size: 24px;"
          border="surround"
          clearable
          @confirm="getData(false, searchQuery)">
          <template slot="suffix">
            <u-button text="查询" type="primary" @click="getData(false, searchQuery)" :disabled="searchLoading">
            </u-button>
          </template>
        </u-input>
      </div>
      <div v-for="item in orders" :key="item.order" class="card" @click="goDetail(item)">
        <div class="row">
          <div>退货单号：</div>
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
      <view class="empty" v-if="orders.length === 0">
        <text>暂无数据</text>
      </view>
    </view>
    <u-toast ref="uToast"></u-toast>
  </view>
</template>

<script>
import { request } from '@/net/request.js'
import ipConfig from '@/net/ipConfig'
import { showToast, showLoading, hideLoading, pageScrollToZero } from '@/utils/index'
const API_URL = {
  findTypeDocumentInfo: 'pdaData/findTypeDocumentInfo',
}

export default {
  data() {
    return {
      ip: ipConfig.getIP(),
      searchQuery: '',
      orders: [],
      isReady: false,
      searchLoading: false,
    }
  },
  onShow() {
    uni.$on('scancodedate', data => {
      let value = data.code.trim()
      this.searchQuery = value
      if (!value) this.showToastLong('扫码内容无效', 'error')
      this.getData(false, value)
    })
    if (this.isReady) {
      pageScrollToZero()
      this.searchQuery = ''
      this.getData(false, this.searchQuery)
    }
  },
  onHide() {
    uni.$off('scancodedate')
  },
  onUnload() {
    uni.$off('scancodedate')
  },
  onPullDownRefresh() {
    this.searchQuery = ''
    this.getData(true, '')
  },
  mounted() {
    this.isReady = true
    this.getData(false, '')
  },
  methods: {
    showToastLong(message, type = 'warning') {
      this.$refs.uToast.show({
        message,
        type: type,
      })
    },
    async getData(isRefresh = false, order = '') {
      if (this.searchLoading) return
      this.searchLoading = true
      if (!isRefresh) showLoading()
      try {
        const res = await request({
          url: API_URL.findTypeDocumentInfo,
          ip: this.ip,
          data: JSON.stringify({
            type: 'C',
            order: order,
          }),
        })
        let { code, data, message } = res.data
        if (code == 200) {
          this.orders = data
          if (isRefresh) this.showToastLong('刷新成功', 'success')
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
    goDetail(item) {
      if (this.searchLoading) return
      let { order } = item
      uni.navigateTo({
        url: `/pages/ManualWarehouse/business_9/list?order=${order}`,
      })
    },
  },
}
</script>

<style scoped lang="scss">
.index {
  position: relative;
  width: 100%;
  box-sizing: border-box;
  padding-top: 112rpx;

  .state {
    position: absolute;
    right: 0;
    color: red;
  }

  ::v-deep.u-tag--mini {
    height: 18px !important;
    line-height: 18px !important;
    padding-left: 10px;
    padding-right: 10px;
  }
}
</style>
