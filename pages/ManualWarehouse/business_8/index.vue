<template>
  <view>
    <div class="index">
      <div class="search">
        <u-input
          placeholder="请输入或扫描单号查询"
          prefixIcon="search"
          prefixIconStyle="font-size: 24px;"
          border="surround"
          v-model="DocumentNumber"
          @confirm="getData(false)">
          <template slot="suffix">
            <u-button text="查询" type="primary" @click="getData(false)" :disabled="searchLoading"></u-button>
          </template>
        </u-input>
      </div>
      <div v-for="item in orders" :key="item.barcode" class="card" @click="goDetail(item)">
        <div class="row" style="color: #333; font-weight: 500">调拨单号：{{ item.DocumentNumber }}</div>
        <div class="row" style="color: #333; font-weight: 500">来源工厂：{{ item.SourceFactory }}</div>
        <div class="row">来源仓库：{{ item.SourceStorehouse }}</div>
        <div class="row">
          <span style="margin-right: 24px">调拨数量：{{ item.ItemQty }}</span>
          <span>接收张数：{{ item.ActQuality }}</span>
        </div>
        <div class="row">
          单据类型：
          <span v-if="item.DocumentType == 'TRANSFER_IN_PLANT'">工厂内调拨 (不良品)</span>
          <span v-else>工厂间调拨</span>
        </div>
        <div class="row">物料编码：{{ item.ItemCode }}</div>
        <div class="row">物料名称：{{ item.materialName }}</div>
        <div class="arrow">
          <u-icon name="arrow-right" color="#999" size="24"></u-icon>
        </div>
      </div>
      <div class="empty" v-if="orders.length == 0">暂无调拨任务</div>
    </div>
    <!--提示 -->
    <u-toast ref="uToast"></u-toast>
  </view>
</template>

<script>
import { request } from '@/net/request.js'
import ipConfig from '@/net/ipConfig'
const API_URL = {
  transferDocumentBusinessInfo: 'pdaData/transferDocumentBusinessInfo',
}
import { showToast, showLoading, hideLoading, pageScrollToZero } from '@/utils/index'
export default {
  data() {
    return {
      ip: ipConfig.getIP(),
      orders: [],
      DocumentNumber: '',
      isReady: false,
      searchLoading: false,
    }
  },
  onShow() {
    uni.$off('scancodedate')
    uni.$on('scancodedate', data => {
      const value = data.code.trim() || ''
      if (!value) return this.showToastLong('扫码内容为空', 'error')
      if (value === this.DocumentNumber) return this.showToastLong('请勿重复扫入', 'error')
      this.DocumentNumber = value
      this.getData(false)
    })
    if (this.isReady) {
      pageScrollToZero()
      this.DocumentNumber = ''
      this.getData(false)
    }
  },
  onHide() {
    uni.$off('scancodedate')
  },
  onUnload() {
    uni.$off('scancodedate')
  },
  mounted() {
    this.isReady = true
    this.getData(false)
  },
  onPullDownRefresh() {
    this.DocumentNumber = ''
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
          url: API_URL.transferDocumentBusinessInfo,
          ip: this.ip,
        })
        let { code, data, message } = res.data
        if (code == 200) {
          const keyword = this.DocumentNumber.trim() // 搜索关键词
          if (keyword) {
            this.orders = data.filter(item => {
              const orderStr = String(item.DocumentNumber).toLowerCase()
              return orderStr.includes(keyword.toLowerCase())
            })
          } else {
            this.orders = data
          }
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
      uni.setStorage({
        key: 'ManualWarehouse1-8',
        data: JSON.stringify(item),
        success: function () {
          uni.navigateTo({
            url: `/pages/ManualWarehouse/business_8/detail`,
          })
        },
      })
    },
  },
}
</script>

<style scoped lang="scss">
.index {
  position: relative;
  width: 100%;
  padding-top: 112rpx;

  .arrow {
    position: absolute;
    right: 12px;
    top: 50%;
    transform: translateY(-50%);
    z-index: 9;
  }

  ::v-deep.u-tag--mini {
    height: 18px !important;
    line-height: 18px !important;
    padding-left: 10px;
    padding-right: 10px;
  }
}
</style>
