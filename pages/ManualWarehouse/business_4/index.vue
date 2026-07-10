<template>
  <view>
    <div class="index">
      <div class="search">
        <u-input
          placeholder="请输入或扫描条码查询"
          prefixIcon="search"
          prefixIconStyle="font-size: 24px;"
          border="surround"
          v-model="barcode"
          @confirm="getData(false, barcode)">
          <template slot="suffix">
            <u-button text="查询" type="primary" @click="getData(false, barcode)" :disabled="searchLoading"></u-button>
          </template>
        </u-input>
      </div>
      <div v-for="item in list" :key="item.id" class="card">
        <div class="row" style="color: #333; font-weight: 500">
          {{ item.barcode }}
        </div>
        <div class="row">{{ item.materialName }}/{{ item.materialCode }}</div>
        <div class="row">物料批次：{{ item.materialBatch }}</div>
        <div class="row">
          <div>所在储区：{{ item.storageName }}</div>
        </div>
        <div class="row">
          所在储位：<span v-if="item.storageSpaceCode">{{ item.storageSpaceCode }}</span>
          <span v-else>空</span>
        </div>
        <div class="row">
          <div>所在工厂：{{ item.factory | factoryName }}</div>
          <div>物料张数：{{ item.materialQty }}</div>
        </div>
        <div class="button" v-if="item.isAllowedToBeListed == 'Y'">
          <u-button type="warning" @click="toDetail(item)" icon="arrow-upward"> 上架 </u-button>
        </div>
      </div>
    </div>
    <!--提示 -->
    <u-toast ref="uToast"></u-toast>
  </view>
</template>

<script>
import { request } from '@/net/request.js'
import ipConfig from '@/net/ipConfig'
import { showToast, showLoading, hideLoading, pageScrollToZero } from '@/utils/index'
const API_URL = {
  findPlateCargoInformation: 'pdaData/ManuallyOperateBusiness/findPlateCargoInformation',
}
export default {
  data() {
    return {
      ip: ipConfig.getIP(),
      barcode: '',
      list: [],
      isReady: false,
      searchLoading: false,
    }
  },
  onShow() {
    uni.$on('scancodedate', data => {
      let value = data.code.trim()
      this.barcode = value
      if (!value) return showToast('扫码内容无效', 'error')
      this.getData(false, value)
    })
    if (this.isReady) {
      pageScrollToZero()
      this.barcode = ''
      this.getData(false, this.barcode)
    }
  },
  mounted() {
    this.isReady = true
    this.getData(false, this.barcode)
  },
  onHide() {
    uni.$off('scancodedate')
  },
  onUnload() {
    uni.$off('scancodedate')
  },
  onPullDownRefresh() {
    this.barcode = ''
    this.getData(true, '')
  },
  methods: {
    showToastLong(message, type = 'warning') {
      this.$refs.uToast.show({
        message,
        type: type,
      })
    },
    async getData(isRefresh = false, barcode = '') {
      if (this.searchLoading) return
      this.searchLoading = true
      if (!isRefresh) showLoading('查询中...')
      try {
        const res = await request({
          url: API_URL.findPlateCargoInformation,
          ip: this.ip,
          data: JSON.stringify({
            barcode: barcode,
          }),
        })
        const { code, data, message } = res.data
        if (code == 200) {
          this.list = data || []
          if (isRefresh) {
            this.showToastLong(message || '刷新成功', 'success')
          }
        } else {
          this.list = []
          this.showToastLong(message || '查询失败，请重试')
        }
      } catch (error) {
        this.list = []
        this.showToastLong(error.errMsg || '网络异常，请检查网络连接')
      } finally {
        uni.hideLoading()
        if (isRefresh) uni.stopPullDownRefresh()
        setTimeout(() => {
          this.searchLoading = false
        }, 1000)
      }
    },
    toDetail(order) {
      if (this.searchLoading) return
      uni.setStorage({
        key: 'ManualWarehouse4-1',
        data: JSON.stringify(order),
        success: function () {
          uni.navigateTo({
            url: `/pages/ManualWarehouse/business_4/detail`,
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
  box-sizing: border-box;
  width: 100%;
  padding-top: 112rpx;

  .button {
    position: absolute;
    right: 16px;
    top: 50%;
    transform: translateY(-50%);
  }
}
</style>
