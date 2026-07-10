<template>
  <view>
    <div class="index" :class="{ 'no-scroll': upShow || downShow }">
      <div class="search">
        <u-notice-bar text="上架时请扫储位编码"></u-notice-bar>
      </div>
      <div v-for="item in orders" :key="item.id" class="card">
        <div class="row">
          任务编号：<span style="color: #666">{{ item.taskNo }}</span>
        </div>
        <div class="row">
          货架信息：<span style="color: #666">{{ item.storageSpaceCode }}</span>
        </div>
        <div class="row">物料编码：{{ item.materialCode }}</div>
        <div class="row">物料名称：{{ item.materialName }}</div>
        <div class="row">工厂信息：{{ item.factory | factoryName }}</div>
        <div class="row">工厂编码：{{ item.factoryCode }}</div>
        <div class="row row_2">
          <span>批次：{{ item.batch }}</span>
          <span>数量：{{ item.number }}</span>
        </div>
        <div class="button">
          <u-button v-show="item.state == 1" type="warning" @click="down(item)" :disabled="submitLoading || initLoading"
            >出库</u-button
          >
          <u-button v-show="item.state == 3" type="primary" @click="up(item)" :disabled="submitLoading || initLoading"
            >上架</u-button
          >
        </div>
      </div>
    </div>

    <!-- 出库 -->
    <u-popup :show="downShow" @close="close" mode="bottom" closeable>
      <view class="submitTip">
        <div class="tip_row">物料编码：{{ info.materialCode }}</div>
        <div class="tip_row">物料名称：{{ info.materialName }}</div>
        <div class="tip_row">
          <span>批次：{{ info.batch }}</span>
          <span style="margin-left: 64rpx">数量：{{ info.number }}</span>
        </div>
        <div class="tip_row" style="color: #19be6b; font-weight: 700; font-size: 16px">
          <u-button type="warning" shape="circle" @click="Outbound" :disabled="submitLoading || initLoading"
            >出库</u-button
          >
        </div>
      </view>
    </u-popup>

    <!-- 上架 -->
    <u-popup :show="upShow" @close="close" mode="bottom" closeable>
      <view class="submitTip">
        <div class="row" style="display: flex; flex-direction: row">
          上架货位：
          <u-input
            placeholder="请扫上架库位编码"
            style="height: 44px; padding-left: 20px"
            :disabled="limit"
            v-model="storageLocation">
          </u-input>
        </div>
        <div class="tip_row">物料编码：{{ info.materialCode }}</div>
        <div class="tip_row">物料名称：{{ info.materialName }}</div>
        <div class="tip_row">
          <span>批次：{{ info.batch }}</span>
          <span style="margin-left: 64rpx">数量：{{ info.number }}</span>
        </div>
        <div class="tip_row" style="color: #19be6b; font-weight: 700; font-size: 16px">
          <u-button type="primary" shape="circle" @click="PutOnShelves" :disabled="submitLoading || initLoading"
            >入库</u-button
          >
        </div>
      </view>
    </u-popup>
    <u-toast ref="uToast"></u-toast>
  </view>
</template>

<script>
import { request } from '@/net/request'
import ipConfig from '@/net/ipConfig'

// 接口统一管理
const API = {
  INFO: 'pdaData/StagnantMaterial/Information',
  OUTBOUND: 'pdaData/StagnantMaterial/Outbound',
  SHELVES: 'pdaData/StagnantMaterial/PutOnShelves',
}
import { pageScrollToZero, showToast, showLoading, hideLoading, togglePullDownRefresh } from '@/utils/index'
export default {
  data() {
    return {
      limit: true,
      ip: '',
      account: '',
      info: {},
      orders: [],
      downShow: false,
      upShow: false,
      storageLocation: '',
      initLoading: false,
      submitLoading: false,
    }
  },
  onLoad() {
    this.ip = ipConfig.getIP()
    this.account = ipConfig.getAccount()
    const type = ipConfig.getType()
    this.limit = type != '1'
    this.loadData() // 页面加载获取数据
    uni.$on('scancodedate', data => {
      this.storageLocation = data.code.trim()
    })
  },
  onPullDownRefresh() {
    this.loadData(true) // 下拉刷新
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
    async loadData(isRefresh = false) {
      if (this.initLoading) return
      this.initLoading = true
      if (!isRefresh) showLoading()
      try {
        const res = await request({
          url: API.INFO,
          ip: this.ip,
        })
        const { code, data, message } = res.data

        if (code === 200) {
          this.orders = data
          if (isRefresh) {
            this.showToastLong(message || '刷新成功', 'success')
          }
        } else {
          this.orders = []
          this.showToastLong(message || '请求失败', 'error')
        }
      } catch (error) {
        this.orders = []
        this.showToastLong(error.errMsg || '请求失败', 'error')
      } finally {
        if (isRefresh) uni.stopPullDownRefresh()
        hideLoading()
        setTimeout(() => {
          this.initLoading = false
        }, 1000)
      }
    },

    // 出库弹窗
    down(order) {
      if (this.initLoading || this.submitLoading) return
      this.info = order
      this.downShow = true
      togglePullDownRefresh(false)
    },

    // 出库
    async Outbound() {
      const { barCode, id } = this.info
      const params = {
        barcode: barCode,
        id,
        account: this.account,
      }
      if (this.submitLoading) return
      this.submitLoading = true
      showLoading('出库中...')
      try {
        const res = await request({
          url: API.OUTBOUND,
          ip: this.ip,
          data: JSON.stringify(params),
        })
        const { code, message } = res.data
        if (code === 200) {
          await this.loadData()
          this.downShow = false
          togglePullDownRefresh(true)
          this.info = {}
          this.showToastLong(message || '出库成功', 'success')
        } else {
          this.showToastLong(message || '请求失败', 'error')
        }
      } catch (error) {
        this.showToastLong(error.errMsg || '请求失败', 'error')
      } finally {
        hideLoading()
        setTimeout(() => {
          this.submitLoading = false
        }, 1000)
      }
    },

    // 上架弹窗
    up(item) {
      if (this.initLoading || this.submitLoading) return
      this.info = item
      this.upShow = true
      togglePullDownRefresh(false)
    },

    // 上架提交
    async PutOnShelves() {
      if (!this.storageLocation) {
        this.showToastLong('请扫上架储位编码', 'error')
        return
      }

      const { barCode, id, factoryCode } = this.info
      const params = {
        id,
        barcode: barCode,
        factoryCode,
        account: this.account,
        storageLocation: this.storageLocation,
      }
      if (this.submitLoading) return
      this.submitLoading = true
      showLoading('上架中...')
      try {
        const res = await request({
          url: API.SHELVES,
          ip: this.ip,
          data: JSON.stringify(params),
        })
        const { code, message } = res.data
        if (code === 200) {
          await this.loadData()
          this.storageLocation = ''
          this.info = {}
          this.upShow = false
          togglePullDownRefresh(true)
          this.showToastLong(message || '上架成功', 'success')
        } else {
          this.storageLocation = ''
          this.showToastLong(message || '请求失败', 'error')
        }
      } catch (error) {
        this.storageLocation = ''
        this.showToastLong(error.errMsg || '请求失败', 'error')
      } finally {
        hideLoading()
        setTimeout(() => {
          this.submitLoading = false
        }, 1000)
      }
    },

    close() {
      this.downShow = false
      this.upShow = false
      togglePullDownRefresh(true)
    },
  },
}
</script>

<style scoped lang="scss">
.index {
  position: relative;
  background-color: #ddd;
  width: 100%;
  padding-top: 112rpx;
  box-sizing: border-box;

  .button {
    position: absolute;
    right: 16px;
    top: 20%;
    transform: translateY(-50%);
  }

  .row_2 {
    display: flex;
    flex-direction: row;

    span {
      flex: 1;
    }
  }
}
</style>
