<template>
  <div class="index" :class="{ 'no-scroll': showDetail }">
    <div class="search">
      <u-input
        v-model="order"
        placeholder="请输入或扫描领料单号"
        prefixIcon="search"
        prefixIconStyle="font-size: 24px;"
        border="surround"
        clearable
        @confirm="getData">
        <template slot="suffix">
          <u-button text="查询" @click="getData" type="primary" :disabled="!order.trim() || searchLoading"> </u-button>
        </template>
      </u-input>
      <div class="info">
        <span style="color: #999">领料单号</span>：{{ order }}
        <div class="state" v-show="order">{{ number }} / {{ totalNumber }}</div>
      </div>
    </div>
    <view class="empty" v-if="orders.length === 0">
      <text>暂无数据</text>
    </view>
    <div v-for="item in orders" :key="item.id" class="card">
      <div class="row">车间名称：{{ item.workShopName }}</div>
      <div class="row">托盘序号：{{ item.barcodeSeq }}</div>
      <div class="row">托盘编号：{{ item.barcode }}</div>
      <div class="row">
        缺料标志：<span v-if="item.lackMaterial == 'Y'">正常</span>
        <span v-else style="color: #f56c6c">缺料</span>
      </div>
      <div class="row">
        失效标志：<span v-if="item.expireMaterial == 'Y'">正常</span>
        <span v-else style="color: #f56c6c">失效</span>
      </div>
      <div class="row">上架货位：{{ item.shelfLocation }}</div>
      <div class="row">
        订单状态：<u-tag
          :type="item.state | stateType"
          :text="item.state | stateName"
          plain
          borderColor="transparent"></u-tag>
      </div>
      <div class="row">所在工厂：{{ item.factory | factoryName }}</div>
      <div class="row">创建时间：{{ item.createTime }}</div>
      <div class="button">
        <u-button
          :type="item | manualActionType"
          @click="handleClick(item)"
          v-if="!searchLoading && !submitLoading"
          :disabled="searchLoading || submitLoading"
          >{{ item | manualActionText }}</u-button
        >
        <div v-if="item.lackMaterial != 'Y' && !item.barcode.includes('_')" style="margin-top: 20rpx">
          <u-button
            plain
            type="error"
            :disabled="searchLoading || submitLoading"
            v-if="!searchLoading && !submitLoading"
            @click="pdaSplitPallet(item)"
            >拆垛</u-button
          >
        </div>
      </div>
      <div class="tongJi">{{ item.finishQuantity }}/{{ item.totalQuantity }}</div>
    </div>
    <u-toast ref="uToast"></u-toast>
    <u-popup :show="showDetail" @close="close" mode="bottom" closeable>
      <div class="submitTip" style="background: #ddd; font-size: 28rpx">
        <div class="card" v-for="item in detailList" :key="item.materialCode">
          <div class="row">物料编号：{{ item.materialCode }}</div>
          <div class="row">物料名称：{{ item.materialName }}</div>
          <div class="row">需求数量：{{ item.qty }}</div>
          <div class="row">库存数量：{{ item.inventoryQty }}</div>
          <div class="row">
            状态提示：<span :style="{ color: item.statusAlert == '欠料' ? 'red' : 'orange' }">{{
              item.statusAlert
            }}</span>
          </div>
        </div>
      </div>
    </u-popup>
  </div>
</template>

<script>
import { request } from '@/net/request'
import ipConfig from '@/net/ipConfig'

// 接口统一管理
const API_URL = {
  findTypeDocumentInfo: 'pdaData/findTypeDocumentInfo',
  FindIncompletePickingList: 'pda/manual/FindIncompletePickingList',
  lockingMaterial: 'pda/manual/lockingMaterial',
  shelvesCacheWarehouse: 'pda/manual/shelvesCacheWarehouse',
  materialInformationPrompt: 'pda/manual/materialInformationPrompt',
  pdaSplitPallet: 'pda/manual/pdaSplitPallet',
}
import { showLoading, hideLoading, pageScrollToZero, togglePullDownRefresh } from '@/utils/index'
export default {
  data() {
    return {
      limit: true,
      ip: '',
      account: '',
      order: '',
      number: '',
      totalNumber: '',
      orders: [],
      isReady: false,
      searchLoading: false,
      submitLoading: false,
      showDetail: false,
      detailList: [],
    }
  },
  onLoad() {
    const type = ipConfig.getType()
    this.limit = type != '1'
    this.ip = ipConfig.getIP()
    this.account = ipConfig.getAccount()
  },
  onShow() {
    uni.$off('scancodedate')
    uni.$on('scancodedate', data => {
      const value = data.code.trim() || ''
      if (!value) return this.showToastLong('扫码内容为空', 'error')
      if (value === this.order) return this.showToastLong('请勿重复扫入', 'error')
      this.order = value
      this.getData(false)
    })
    if (this.isReady) {
      this.getData(false)
      pageScrollToZero()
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
    if (this.order) {
      this.getData(false)
      pageScrollToZero()
    }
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
    async getData(isRefresh = false) {
      if (this.searchLoading) return
      this.searchLoading = true
      if (!isRefresh) showLoading()
      try {
        const res = await request({
          url: API_URL.FindIncompletePickingList,
          ip: this.ip,
          data: JSON.stringify({
            orderCode: this.order,
          }),
        })
        await this.update()
        const { code, data, message } = res.data
        if (code == 200) {
          this.orders = data
          if (isRefresh) {
            this.showToastLong('刷新成功', 'success')
          }
        } else {
          this.orders = []
          this.showToastLong(message || '加载失败', 'error')
        }
      } catch (error) {
        this.orders = []
        this.showToastLong(error.errMsg || '请求失败', 'error')
      } finally {
        hideLoading()
        if (isRefresh) uni.stopPullDownRefresh()
        setTimeout(() => {
          this.searchLoading = false
        }, 1000)
      }
    },
    handleClick(item) {
      if (this.searchLoading || this.submitLoading) return
      if (item.state == 0 && item.lackMaterial == 'Y') {
        this.start(item)
      } else if (item.state == 1) {
        this.goDetail(item)
      } else if (item.state == 2) {
        this.shelvesCacheWarehouse(item)
      }
      if (item.lackMaterial != 'Y') {
        return this.materialInformationPrompt(item)
      }
    },
    // 开始锁定
    async start(order) {
      uni.setStorageSync('SelectionWarehouse1-1', JSON.stringify(order))
      this.lockingMaterial(order)
    },
    async lockingMaterial(order) {
      if (this.submitLoading) return
      this.submitLoading = true
      showLoading('锁定中...')
      try {
        const info = {
          barcode: order.barcode,
          factory: order.factory,
          executableFlag: order.executableFlag,
        }
        const res = await request({
          url: API_URL.lockingMaterial,
          ip: this.ip,
          data: JSON.stringify(info),
        })
        const { code } = res.data
        if (code == 200) {
          uni.navigateTo({
            url: `/pages/SelectionWarehouse/business1/detail`,
          })
        }
      } catch (error) {
        this.showToastLong(error.errMsg || '锁定失败', 'error')
      } finally {
        hideLoading()
        setTimeout(() => {
          this.submitLoading = false
        }, 1500)
      }
    },
    // 去配板
    goDetail(order) {
      uni.setStorageSync('SelectionWarehouse1-1', JSON.stringify(order))
      uni.navigateTo({
        url: `/pages/SelectionWarehouse/business1/detail`,
      })
    },
    //托盘出库
    async shelvesCacheWarehouse(info) {
      if (this.submitLoading) return
      this.submitLoading = true
      showLoading('提交中...')
      try {
        const params = {
          barcode: info.barcode,
          account: this.account,
        }
        const res = await request({
          url: API_URL.shelvesCacheWarehouse,
          ip: this.ip,
          data: JSON.stringify(params),
        })
        const { code, message } = res.data
        if (code == 200) {
          await this.getData(false)
          this.showToastLong(message || '上架成功', 'success')
        } else {
          this.showToastLong(message || '上架失败', 'error')
        }
      } catch (error) {
        this.showToastLong(error.errMsg || '上架失败', 'error')
      } finally {
        hideLoading()
        setTimeout(() => {
          this.submitLoading = false
        }, 1500)
      }
    },
    async update() {
      try {
        const res = await request({
          url: API_URL.findTypeDocumentInfo,
          ip: this.ip,
          data: JSON.stringify({
            type: 'E',
            order: this.order,
          }),
        })

        const { code, data, message } = res.data
        if (code == 200) {
          if (data.length > 0) {
            this.number = data[0].number
            this.totalNumber = data[0].totalNumber
          }
        } else {
        }
      } catch (error) {}
    },
    // 物料信息提示
    async materialInformationPrompt(order) {
      if (this.submitLoading) return
      this.submitLoading = true
      showLoading('查询中...')
      let { barcode } = order
      try {
        const res = await request({
          url: API_URL.materialInformationPrompt,
          ip: this.ip,
          data: JSON.stringify({
            barcode: barcode,
          }),
        })
        const { code, message, data } = res.data
        if (code == 200) {
          this.detailList = data || []
          this.showDetail = true
          togglePullDownRefresh(false)
        } else {
          this.showToastLong(message || '物料信息提示失败', 'error')
        }
      } catch (error) {
        this.showToastLong(error.errMsg || '物料信息提示失败', 'error')
      } finally {
        hideLoading()
        setTimeout(() => {
          this.submitLoading = false
        }, 1000)
      }
    },
    async pdaSplitPallet(order) {
      if (this.submitLoading) return
      this.submitLoading = true
      let { barcode } = order
      showLoading('拆垛中...')
      try {
        const res = await request({
          url: API_URL.pdaSplitPallet,
          ip: this.ip,
          data: JSON.stringify({
            barcode: barcode,
          }),
        })
        const { code, message } = res.data
        if (code == 200) {
          await this.getData(false)
          this.showToastLong(message || '拆垛成功', 'success')
        } else {
          this.showToastLong(message || '拆垛失败', 'error')
        }
      } catch (error) {
        this.showToastLong(error.errMsg || '拆垛失败', 'error')
      } finally {
        hideLoading()
        setTimeout(() => {
          this.submitLoading = false
        }, 1000)
      }
    },
    close() {
      this.showDetail = false
      togglePullDownRefresh(true)
    },
  },
}
</script>

<style scoped lang="scss">
.index {
  // background-color: #f5f5f5;
  padding-top: 224rpx;
  box-sizing: border-box;
}

.search {
  position: fixed;
  box-sizing: border-box;
  height: 224rpx;
  z-index: 99;
  .info {
    position: relative;
    box-sizing: border-box;
    color: #00492d;
    padding-left: 32rpx;
    line-height: 112rpx;
    background-color: white;
    .state {
      position: absolute;
      color: red;
      right: 24rpx;
      top: 50%;
      transform: translateY(-50%);
    }
  }
}

.card {
  background: #fff;
  padding: 30rpx;
  position: relative;
}

.row {
  font-size: 28rpx;
  color: #333;
  line-height: 44rpx;
}

.button {
  position: absolute;
  right: 24rpx;
  top: 50%;
  transform: translateY(-50%);
  // display: flex;
  // flex-direction: row;
  // justify-content: flex-end;
}

.tongJi {
  position: absolute;
  right: 16px;
  top: 8px;
  color: red;
  font-size: 16px;
}
</style>
