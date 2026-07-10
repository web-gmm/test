<template>
  <view>
    <div class="index" :class="{ 'no-scroll': show }">
      <div class="search">
        <u-notice-bar text="请扫货位编码"></u-notice-bar>
        <u-input
          v-model="orderCode"
          placeholder="请扫货位编码查询"
          prefixIcon="search"
          prefixIconStyle="font-size: 24px;"
          border="surround"
          clearable
          @confirm="getOrder(false, orderCode)">
          <template slot="suffix">
            <u-button text="查询" type="primary" @click="getOrder(false, orderCode)"> </u-button>
          </template>
        </u-input>
      </div>
      <div class="empty" v-if="orders.length == 0">暂无数据</div>
      <div v-for="item in orders" :key="item.id" class="card">
        <div class="row">
          订单编号：<span style="color: #666">{{ item.orderCode }}</span>
        </div>
        <div class="row">条码编号：{{ item.barcode }}</div>
        <div class="row">
          <span>货位信息：{{ item.location }}</span>
        </div>
        <div class="row">
          <span> 物料张数：{{ item.number }} </span>
        </div>
      </div>
    </div>
    <!--下架 -->
    <u-popup :show="show" @close="close" mode="bottom" closeable>
      <div class="submitTip">
        <div class="tip_row">
          订单编号：<span style="color: #666">{{ info.orderCode }}</span>
        </div>
        <div class="tip_row" style="color: #333">条码编号：{{ info.barcode }}</div>
        <div class="tip_row" style="color: #333">
          <div>
            货位信息：
            <u-input
              :placeholder="`${info.location}`"
              style="height: 44px; padding-left: 20px"
              v-model="info.location"
              :disabled="limit">
            </u-input>
          </div>
        </div>
        <div class="tip_row" style="color: #333">物料张数：{{ info.number }}</div>
        <div class="tip_row tip_operate">
          <u-button
            type="primary"
            shape="circle"
            style="height: 36px; margin-right: 8px"
            @click="matchBoardShelves"
            :disabled="submitLoading"
            v-if="!submitLoading">
            下架
          </u-button>
        </div>
      </div>
    </u-popup>
    <u-toast ref="uToast"></u-toast>
  </view>
</template>

<script>
import { request } from '@/net/request'
import ipConfig from '@/net/ipConfig'
import { togglePullDownRefresh, showLoading, hideLoading } from '@/utils/index.js'
const API_URL = {
  matchBoard: 'pdaData/matchBoard',
  matchBoardShelves: 'pdaData/matchBoardShelves',
}
export default {
  data() {
    return {
      limit: true,
      ip: ipConfig.getIP(),
      account: ipConfig.getAccount(),
      orders: [],
      info: {}, //扫码查询到的一条数据
      orderCode: '',
      show: false,
      submitLoading: false,
    }
  },
  onLoad() {
    this.limit = ipConfig.getType() !== '1'
  },
  mounted() {
    this.getOrder(false)
    uni.$off('scancodedate')
    uni.$on('scancodedate', data => {
      let code = data.code.trim()
      if (!code) return this.showToastLong('扫码内容无效', 'error')
      this.findLocation(code)
    })
  },
  onUnload() {
    uni.$off('scancodedate')
  },
  onPullDownRefresh() {
    this.orderCode = ''
    this.getOrder(true, '')
  },
  methods: {
    showToastLong(message, type = 'warning') {
      this.$refs.uToast.show({
        message,
        type: type,
      })
    },
    async getOrder(isRefresh = false, orderCode = '') {
      if (!isRefresh) showLoading()
      try {
        const res = await request({
          url: API_URL.matchBoard,
          method: 'GET',
          ip: this.ip,
        })
        let { code, data, message } = res.data
        if (code == 200) {
          this.orders = data
          if (isRefresh) this.showToastLong('刷新成功', 'success')
          if (orderCode) {
            this.orders = data.filter(item => item.orderCode.toLowerCase().includes(orderCode.toLowerCase()))
          }
        } else {
          this.showToastLong(message, 'error')
          this.orders = []
        }
      } catch (err) {
        this.showToastLong(err.errMsg || '请求失败', 'error')
        this.orders = []
        console.log(err)
      } finally {
        hideLoading()
        if (isRefresh) {
          uni.stopPullDownRefresh()
        }
      }
    },
    async findLocation(value) {
      showLoading('查找中...')
      try {
        const res = await request({
          url: API_URL.matchBoard,
          method: 'GET',
          ip: this.ip,
        })
        let { code, data, message } = res.data
        if (code == 200) {
          this.orders = data
          let filterOrders = data.filter(order => order.location == value)
          if (filterOrders.length > 0) {
            this.info = filterOrders[0]
            this.show = true
            togglePullDownRefresh(false)
          } else {
            this.showToastLong('此储位没有下架任务', 'error')
          }
        } else {
          this.showToastLong(message, 'error')
          this.orders = []
        }
      } catch (err) {
        this.showToastLong(err.errMsg || '请求失败', 'error')
        this.orders = []
      } finally {
        hideLoading()
      }
    },
    async matchBoardShelves() {
      if (this.submitLoading) return
      this.submitLoading = true
      showLoading('下架中...', 'error')
      try {
        let data = {
          ...this.info,
          account: this.account,
        }
        const res = await request({
          url: API_URL.matchBoardShelves,
          ip: this.ip,
          data: JSON.stringify(data),
        })
        let { code, message } = res.data
        if (code == 200) {
          this.showToastLong(message || '下架成功', 'success')
          this.show = false
          togglePullDownRefresh(true)
        } else {
          this.showToastLong(message || '下架失败', 'error')
        }
      } catch (err) {
        this.showToastLong(err.errMsg || '请求失败', 'error')
      } finally {
        hideLoading()
        setTimeout(() => {
          this.submitLoading = false
        }, 500)
      }
    },
    close() {
      this.show = false
      togglePullDownRefresh(true)
    },
  },
}
</script>

<style scoped lang="scss">
.ingColor {
  color: $uni-color-error;
}

.finishColor {
  color: $uni-color-success;
}

.index {
  position: relative;
  width: 100%;
  box-sizing: border-box;
  padding-top: 224rpx;

  .search {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    height: 224rpx;
    box-sizing: border-box;
  }
}
</style>
