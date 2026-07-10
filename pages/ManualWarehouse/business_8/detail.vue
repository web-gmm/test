<template>
  <view class="index" :class="{ 'no-scroll': show }">
    <div class="top_tip">
      <u-notice-bar text="点击调拨按钮,然后扫目标储位编码"></u-notice-bar>
      <div class="detail_content">
        <u-divider :hairline="true"></u-divider>
        <div class="detail_row">
          <div class="detail_name">物料名称</div>
          <div class="detail_value">{{ order.materialName }}</div>
        </div>
        <div class="detail_row">
          <div class="detail_name">物料编码</div>
          <div class="detail_value">{{ order.ItemCode }}</div>
        </div>
        <u-divider :hairline="true"></u-divider>
        <div class="detail_row">
          <div class="detail_name">调拨数量</div>
          <div class="detail_value">{{ order.ItemQty }}</div>
          <div class="detail_name">接收张数</div>
          <div class="detail_value">{{ order.ActQuality }}</div>
        </div>
        <u-divider :hairline="true"></u-divider>
      </div>
    </div>
    <div class="card" v-for="item in list" :key="item.barcode">
      <div class="card_content">
        <div class="row">容器条码：{{ item.barcode }}</div>
        <div class="row">可用数量：{{ item.availableNumber }}</div>
        <div class="row">储区名称：{{ item.storageName }}</div>
        <div class="row">储位编码：{{ item.storageSpaceCode }}</div>
        <div class="card_operate">
          <u-button type="warning" @click="getInfo(item)" :disabled="initLoading || submitLoading">调拨 </u-button>
        </div>
      </div>
    </div>
    <div class="empty" v-if="list.length == 0">暂无数据</div>
    <u-toast ref="uToast"></u-toast>
    <!-- 调拨 -->
    <u-popup :show="show" @close="close" mode="bottom" closeable>
      <view class="submitTip">
        <div class="tip_row" style="color: #333">起始储位：{{ currentInfo.storageSpaceCode }}</div>
        <div class="tip_row" style="color: #333">
          目标储位：
          <u-input
            placeholder="请扫目标储位"
            style="height: 44px; padding-left: 20px"
            v-model="endStorageSpaceCode"
            :disabled="limit">
          </u-input>
        </div>
        <div class="tip_row" style="color: #333">容器条码：{{ currentInfo.barcode }}</div>
        <div class="tip_row">可用数量：{{ currentInfo.availableNumber }}</div>
        <div class="tip_row">储区名称：{{ currentInfo.storageName }}</div>
        <div class="tip_row tip_operate">
          <u-button
            type="primary"
            shape="circle"
            style="height: 36px; margin-right: 8px"
            @click="transferDocumentBusinessCommitInfo"
            :disabled="submitLoading"
            >调拨
          </u-button>
        </div>
      </view>
    </u-popup>
  </view>
</template>

<script>
import { request } from '@/net/request.js'
import ipConfig from '@/net/ipConfig'
const API_URL = {
  transferDocumentBusinessAreaInfo: 'pdaData/transferDocumentBusinessAreaInfo',
  transferDocumentBusinessCommitInfo: 'pdaData/transferDocumentBusinessCommitInfo',
}
import { showToast, showLoading, hideLoading, togglePullDownRefresh } from '@/utils/index'
export default {
  data() {
    return {
      limit: false,
      account: ipConfig.getAccount(),
      ip: ipConfig.getIP(),
      endStorageSpaceCode: '',
      order: {},
      list: [],
      currentInfo: {},
      show: false,
      initLoading: false,
      submitLoading: false,
    }
  },
  onLoad() {
    const type = ipConfig.getType()
    this.limit = type != '1'
  },
  mounted() {
    this.order = JSON.parse(uni.getStorageSync('ManualWarehouse1-8'))
    this.getData(false)
  },
  methods: {
    showToastLong(message, type = 'warning') {
      this.$refs.uToast.show({
        message,
        type: type,
      })
    },
    async getData(isRefresh = false) {
      if (this.initLoading) return
      this.initLoading = true
      if (!isRefresh) showLoading()
      try {
        const res = await request({
          url: API_URL.transferDocumentBusinessAreaInfo,
          ip: this.ip,
          data: JSON.stringify(this.order),
        })
        let { code, data, message } = res.data
        if (code == 200) {
          this.list = data ? data : []
          if (this.list.length == 0) {
            this.showToastLong('全部完成', 'success')
            setTimeout(() => {
              uni.navigateBack({
                delta: 1,
              })
            }, 1000)
            return
          }
          if (isRefresh) this.showToastLong('刷新成功', 'success')
        } else {
          this.list = []
          this.showToastLong(message || '请求失败', 'error')
        }
      } catch (err) {
        this.list = []
        this.showToastLong(err.errMsg || '请求失败', 'error')
      } finally {
        hideLoading()
        if (isRefresh) {
          uni.stopPullDownRefresh()
        }
        setTimeout(() => {
          this.initLoading = false
        }, 500)
      }
    },
    getInfo(item) {
      if (this.initLoading || this.submitLoading) return
      this.currentInfo = item
      this.show = true
      togglePullDownRefresh(false)
    },
    async transferDocumentBusinessCommitInfo() {
      if (!this.endStorageSpaceCode) return this.showToastLong('请目标扫储位编码', 'error')
      if (this.submitLoading) return
      this.submitLoading = true
      showLoading('提交中...')
      try {
        let params = {
          endStorageSpaceCode: this.endStorageSpaceCode,
          id: this.order.id,
          account: this.account,
          ...this.currentInfo,
        }
        const res = await request({
          url: API_URL.transferDocumentBusinessCommitInfo,
          ip: this.ip,
          data: JSON.stringify(params),
        })
        let { code, data, message } = res.data
        if (code == 200) {
          this.showToastLong(message || '提交成功', 'success')
          this.show = false
          togglePullDownRefresh(true)
          this.endStorageSpaceCode = ''
          setTimeout(() => {
            uni.navigateBack()
          }, 1000)
        } else {
          this.showToastLong(message || '请求失败', 'error')
        }
      } catch (err) {
        this.showToastLong(err.errMsg || '请求失败', 'error')
      } finally {
        hideLoading()
        setTimeout(() => {
          this.submitLoading = false
        }, 1000)
      }
    },
    close() {
      this.show = false
      togglePullDownRefresh(true)
      this.endStorageSpaceCode = ''
    },
  },
  onShow() {
    uni.$on('scancodedate', data => {
      let value = data.code.trim()
      this.endStorageSpaceCode = value
    })
  },
  onHide() {
    uni.$off('scancodedate')
  },
  onUnload() {
    uni.$off('scancodedate')
    uni.removeStorageSync('ManualWarehouse1-8')
  },
  onPullDownRefresh() {
    this.getData(true)
  },
}
</script>

<style scoped lang="scss">
.index {
  position: relative;
  box-sizing: border-box;
  background-color: #ddd;
  padding-top: 176px;

  .top_tip {
    position: fixed;
    height: 176px;
    top: 0;
    left: 0;
    right: 0;
    z-index: 99;
  }

  .card_operate {
    position: absolute;
    top: 50%;
    right: 32rpx;
    transform: translateY(-50%);
  }

  .detail_row {
    font-size: 26rpx;
  }
}
</style>
