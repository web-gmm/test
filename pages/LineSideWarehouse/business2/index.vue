<template>
  <view>
    <u-toast ref="uToast"></u-toast>
    <view class="index">
      <view class="search">
        <u-input
          placeholder="请输入或扫描条码"
          prefixIcon="search"
          prefixIconStyle="font-size: 24px;"
          border="surround"
          v-model="barcode"
          @confirm="loadData(false)"
          clearable>
          <template slot="suffix">
            <u-button text="查询" type="primary" @click="loadData(false)" :disabled="searchLoading"></u-button>
          </template>
        </u-input>
      </view>

      <!-- 空数据 -->
      <view class="empty" v-if="list.length === 0">
        <text>暂无数据</text>
      </view>

      <div v-for="item in list" :key="item.id" class="card">
        <div class="row" style="color: #333; font-weight: 500">
          {{ item.barcode }}
        </div>
        <div class="row">{{ item.materialName }} / {{ item.materialCode }}</div>
        <div class="row">物料批次：{{ item.materialBatch }}</div>
        <div class="row">
          <div>所在工厂：{{ item.factory | factoryName }}</div>
          <div>物料张数：{{ item.materialQty }}</div>
        </div>
        <div class="button">
          <u-button type="warning" @click="toDetail(item)" icon="arrow-upward" :disabled="searchLoading">入库</u-button>
        </div>
      </div>
    </view>
  </view>
</template>

<script>
import { request } from '@/net/request.js'
import ipConfig from '@/net/ipConfig'

// ====================== 接口统一管理 ======================
const API = {
  findPlateCargoInfo: 'pdaData/ManuallyOperateAreaBusiness/findPlateCargoInfo',
}
import { pageScrollToZero, showToast, showLoading, hideLoading } from '@/utils/index'
export default {
  data() {
    return {
      account: ipConfig.getAccount(),
      ip: ipConfig.getIP(),
      barcode: '',
      list: [],
      isRefresh: false,
      searchLoading: false,
    }
  },
  onShow() {
    // 扫码监听
    uni.$off('scancodedate')
    uni.$on('scancodedate', data => {
      let code = data.code.trim()
      if (code) {
        this.barcode = code
        this.loadData()
      } else {
        this.showToastLong('扫码内容无效', 'error')
      }
    })
    if (this.isRefresh) {
      pageScrollToZero()
      this.barcode = ''
      this.loadData()
    }
  },
  onHide() {
    uni.$off('scancodedate')
  },
  onUnload() {
    uni.$off('scancodedate')
  },
  onPullDownRefresh() {
    this.loadData(true) // 下拉刷新
  },
  mounted() {
    this.isRefresh = true
    this.loadData()
  },
  methods: {
    showToastLong(message, type = 'warning') {
      this.$refs.uToast.show({
        message,
        type: type,
      })
    },
    async loadData(isRefresh = false) {
      if (this.searchLoading) return
      this.searchLoading = true
      if (!isRefresh) showLoading('查询中...')
      try {
        const params = {
          barcode: this.barcode,
        }
        const res = await request({
          url: API.findPlateCargoInfo,
          ip: this.ip,
          data: JSON.stringify(params),
        })
        let { code, data, message } = res.data
        if (code == 200) {
          this.list = data || []
          if (isRefresh) {
            this.showToastLong('刷新成功', 'success')
          }
        } else {
          this.list = []
          this.showToastLong(message || '请求失败', 'error')
        }
      } catch (err) {
        this.list = []
        this.showToastLong(err.errMsg || '请求失败', 'error')
      } finally {
        hideLoading()
        if (isRefresh) uni.stopPullDownRefresh()
        setTimeout(() => {
          this.searchLoading = false
        }, 500)
      }
    },
    toDetail(order) {
      if (this.searchLoading) return
      uni.setStorageSync('LineSideWarehouse2-1', JSON.stringify(order))
      uni.navigateTo({
        url: `/pages/LineSideWarehouse/business2/detail`,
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

  .empty {
    text-align: center;
    padding: 100rpx 0;
    color: #999;
    font-size: 28rpx;
  }

  .button {
    position: absolute;
    right: 16px;
    top: 50%;
    transform: translateY(-50%);
  }
}
</style>
