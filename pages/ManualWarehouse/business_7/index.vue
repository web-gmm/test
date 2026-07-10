<template>
  <view>
    <div class="index" :class="{ 'no-scroll': downShow || upShow }">
      <div class="search">
        任务总条数：<span>{{ number }}</span>
      </div>
      <div v-for="item in orders" :key="item.id" class="card">
        <div class="card_content">
          <div class="row">领料单号：{{ item.orderNumber }}</div>
          <div class="tip_row">产线信息:{{ item.workshopName }}</div>
          <div class="tip_row">
            子批次号：<span style="color: #666">{{ item.subBatchNumber }}</span>
          </div>
          <div class="row">
            补料数量：<span style="color: #666">{{ item.estQuality }}</span>
          </div>
          <div class="row">实收数量：{{ item.actQuality }}</div>
          <div class="row">物料名称：{{ item.materialName }}</div>
          <div class="row">物料编码：{{ item.materialCode }}</div>
          <div class="row">
            <span>下架货位：{{ item.shelfLocation }}</span>
          </div>
          <div class="button" v-if="!submitLoading && !initLoading">
            <u-button
              v-show="item.lowerShelf == 0"
              type="warning"
              @click="down(item)"
              icon="arrow-downward"
              :disabled="initLoading || submitLoading">
              下架
            </u-button>
            <u-button
              v-show="item.lowerShelf == 1 && item.inboundStatus == 0"
              type="primary"
              @click="up(item)"
              icon="arrow-upward"
              :disabled="initLoading || submitLoading"
              >入库</u-button
            >
          </div>
        </div>
      </div>
      <div class="empty" v-if="orders.length == 0">暂无任务</div>
    </div>
    <!-- 下架 -->
    <u-popup :show="downShow" @close="close" mode="bottom" closeable :closeOnClickOverlay="false">
      <view class="submitTip">
        <div class="tip_row">
          下架货位：{{ info.shelfLocation }}
          <u-input
            :placeholder="`${info.shelfLocation}`"
            style="height: 44px; padding-left: 20px"
            v-model="storageSpaceCodeDown"
            :disabled="limit">
          </u-input>
        </div>
        <div class="tip_row">
          补料数量：<span style="color: #666">{{ info.estQuality }}</span>
        </div>
        <div class="tip_row">实收数量：{{ info.actQuality }}</div>
        <div class="tip_row">物料名称：{{ info.materialName }}</div>
        <div class="tip_row">物料编码：{{ info.materialCode }}</div>
        <div class="tip_row" style="color: #19be6b; font-weight: 700; font-size: 16px">
          <u-button
            type="warning"
            shape="circle"
            @click="manualShelvesPallets"
            icon="arrow-downward"
            :disabled="submitLoading"
            >下架
          </u-button>
        </div>
      </view>
    </u-popup>
    <!-- 入库 -->
    <u-popup :show="upShow" @close="close" mode="bottom" closeable :closeOnClickOverlay="false">
      <view class="submitTip">
        <div class="tip_row">下架货位：{{ info.shelfLocation }}</div>
        <div class="row" @click="showPicker">
          <div style="position: relative; display: flex; flex-direction: row">
            入库站点：
            <u-input
              placeholder="请选择"
              disabled
              v-model="siteCode"
              suffixIcon="arrow-right"
              suffixIconStyle="color: #909399;right:16px">
            </u-input>
          </div>
        </div>
        <div class="tip_row">
          补料数量：<span style="color: #666">{{ info.estQuality }}</span>
        </div>
        <div class="tip_row">实收数量：{{ info.actQuality }}</div>
        <div class="tip_row">物料名称：{{ info.materialName }}</div>
        <div class="tip_row">物料编码：{{ info.materialCode }}</div>
        <div class="tip_row" style="color: #19be6b; font-weight: 700; font-size: 16px">
          <u-button
            type="primary"
            shape="circle"
            @click="manualPalletInbound"
            icon="arrow-upward"
            :disabled="submitLoading"
            >入库
          </u-button>
        </div>
      </view>
    </u-popup>
    <!--提示 -->
    <u-toast ref="uToast"></u-toast>
    <u-picker :show="showSelect" :columns="columns" @cancel="close" @confirm="confirm" keyName="siteCode"> </u-picker>
  </view>
</template>

<script>
import { request } from '@/net/request'
import ipConfig from '@/net/ipConfig'
import { showToast, showLoading, hideLoading, togglePullDownRefresh } from '@/utils/index'
const API_URL = {
  findInboundSite: 'pda/findInboundSite',
  findPalletShelves: 'pda/feeding/findPalletShelves',
  manualShelvesPallets: 'pda/feeding/manualShelvesPallets',
  manualPalletInbound: 'pda/feeding/manualPalletInbound',
}
export default {
  data() {
    return {
      limit: true,
      ip: ipConfig.getIP(),
      account: ipConfig.getAccount(),
      orders: [],
      info: {},
      downShow: false,
      upShow: false,
      upLoading: false,
      storageSpaceCodeDown: '',
      siteCode: '4001',
      showSelect: false,
      columns: [],
      initLoading: false,
      submitLoading: false,
      number: '',
    }
  },
  onLoad() {
    const type = ipConfig.getType()
    this.limit = type != 1
  },
  mounted() {
    this.getData()
    this.getSiteList()
  },
  onShow() {
    uni.$on('scancodedate', data => {
      let value = data.code.trim()
      if (!value) return this.showToastLong('扫码内容无效', 'error')
      this.storageSpaceCodeDown = value
    })
  },
  onHide() {
    uni.$off('scancodedate')
  },
  onUnload() {
    uni.$off('scancodedate')
  },
  onPullDownRefresh() {
    this.getData(true)
  },
  methods: {
    showToastLong(message, type = 'warning') {
      this.$refs.uToast.show({
        message,
        type: type,
      })
    },
    async getSiteList() {
      try {
        const res = await request({
          url: API_URL.findInboundSite,
          ip: this.ip,
        })
        let { code, data, message } = res.data
        if (code == 200) {
          this.columns = [data]
        } else {
          this.columns = []
          this.showToastLong(message || '请求失败', 'error')
        }
      } catch (err) {
        this.columns = []
        this.showToastLong(err.errMsg || '请求失败', 'error')
      } finally {
      }
    },
    async getData(isRefresh = false) {
      if (this.initLoading) return
      this.initLoading = true
      if (!isRefresh) showLoading()
      try {
        const res = await request({
          url: API_URL.findPalletShelves,
          ip: this.ip,
        })
        let { code, data, message } = res.data
        if (code == 200) {
          this.orders = data
          if (data.length > 0) {
            this.number = data[0].number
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
          this.initLoading = false
        }, 1000)
      }
    },
    //下架
    down(order) {
      if (this.initLoading) return
      this.info = order
      this.downShow = true
      togglePullDownRefresh(false)
    },
    async manualShelvesPallets() {
      if (this.storageSpaceCodeDown != this.info.shelfLocation) return this.showToastLong('扫码错误', 'error')
      if (this.submitLoading) return
      this.submitLoading = true
      showLoading('下架中...')
      try {
        let params = {
          barcode: this.info.barcode,
          account: this.account,
          shelfLocation: this.storageSpaceCodeDown,
        }
        const res = await request({
          url: API_URL.manualShelvesPallets,
          ip: this.ip,
          data: JSON.stringify(params),
        })
        let { code, message } = res.data
        if (code == 200) {
          await this.getData(false)
          this.showToastLong(message || '下架成功', 'success')
          this.storageSpaceCodeDown = ''
          this.downShow = false
          togglePullDownRefresh(true)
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
    //入库
    up(item) {
      if (this.initLoading) return
      this.info = item
      this.upShow = true
      togglePullDownRefresh(false)
    },
    async manualPalletInbound() {
      if (!this.siteCode) return showToast('请选择入库站点')
      if (this.submitLoading) return
      this.submitLoading = true
      showLoading('入库中...')
      try {
        let params = {
          barcode: this.info.barcode,
          account: this.account,
          siteCode: this.siteCode,
        }
        const res = await request({
          url: API_URL.manualPalletInbound,
          ip: this.ip,
          data: JSON.stringify(params),
        })
        let { code, message } = res.data
        if (code == 200) {
          await this.getData(false)
          this.showToastLong(message || '入库成功', 'success')
          this.siteCode = '4001'
          this.upShow = false
          togglePullDownRefresh(true)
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
    showPicker() {
      this.showSelect = true
    },
    confirm(val) {
      this.siteCode = val.value[0].siteCode
      this.showSelect = false
    },
    close() {
      this.downShow = false
      this.upShow = false
      this.storageSpaceCodeDown = ''
      this.siteCode = '4001'
      this.showSelect = false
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
.search {
  display: flex;
  flex-direction: row;
  align-items: center;
  padding-left: 32rpx;
  background-color: white;
  span {
    color: #00492d;
    font-size: 32rpx;
    font-weight: 700;
  }
}
.index {
  position: relative;
  background-color: #ddd;
  width: 100%;
  padding-top: 128rpx;
  .button {
    position: absolute;
    right: 16px;
    top: 20%;
    transform: translateY(-50%);
  }
}
</style>
