<template>
  <div>
    <view class="index" :class="{ 'no-scroll': showUp }">
      <div v-for="item in orders" :key="item.id" class="card">
        <div class="row">
          <div>订单/行号：</div>
          <div>{{ item.purchaseNumber }}/{{ item.lineNumber }}</div>
        </div>
        <div class="row">
          <div class="column">
            单据状态：
            <span
              :style="{ color: item.state == '1' ? 'orange' : item.state == '2' ? 'green' : 'grey', fontWeight: 700 }"
              >{{ item.state == 0 ? '初始' : item.state == '1' ? '执行中' : '完成' }}</span
            >
          </div>
        </div>
        <div class="row">
          <div>物料名称：</div>
          <div style="font-size: 12px">{{ item.materialName }}</div>
        </div>
        <div class="row">
          <div>物料编码：</div>
          <div>{{ item.materialCode }}</div>
        </div>
        <div class="row">
          <div class="column">
            退货/下架数量：
            <span style="color: #5ac725">{{ item.callbackNum }}/{{ item.shelfNum }}</span>
          </div>
        </div>
        <div class="row">推荐货位：{{ item.recommendStorage }}</div>
        <div class="row">
          <div class="column">所在工厂：{{ item.factory | factoryName }}</div>
        </div>
        <div class="row">
          <div>创建时间：{{ item.createTime }}</div>
        </div>
        <div class="btn">
          <u-button
            type="warning"
            icon="arrow-downward"
            @click="handleItem(item)"
            :disabled="initLoading || searchLoading || submitLoading"
            >下架</u-button
          >
        </div>
      </div>
      <view class="empty" v-if="orders.length === 0">
        <text>暂无数据</text>
      </view>
    </view>
    <!-- 下架弹窗 -->
    <u-popup :show="showUp" @close="close" mode="bottom" closeable bgColor="#ddd">
      <view class="popup-header">
        <div style="margin-bottom: 12rpx">
          <span style="color: #999">物料名称/编码：</span>
          <span style="color: #00492d">{{ currentRow.materialName }}/{{ currentRow.materialCode }}</span>
        </div>
        <div style="margin-bottom: 12rpx">
          <span style="color: #999">退货数量：</span>
          <span style="color: #00492d; font-weight: 700">{{ currentRow.callbackNum }}</span>
        </div>
        <u-search
          clearabled
          shape="square"
          actionText="查询"
          v-model.trim="locationCode"
          @search="getStockListByLocationCode(locationCode)"
          @custom="getStockListByLocationCode(locationCode)"
          placeholder="请扫描或输入储位信息，进行库存查询">
        </u-search>
      </view>
      <div class="wrap">
        <div class="popup-body" ref="popupBody">
          <div class="card2" v-for="item in stockList" :key="item.barcode">
            <div class="row">
              <div class="column">容器条码:{{ item.barcode }}</div>
            </div>
            <div class="row">物料批次:{{ item.materialBatch }}</div>

            <div class="row">
              <div class="column">数量: {{ item.availableNumber }}</div>
            </div>
            <div class="row" style="margin-top: 24rpx; margin-bottom: 24rpx">
              <u-input
                v-model="item.number"
                placeholder="请输入退货数量"
                clearable
                :focus="item.barcode == barcode"
                @focus="inputFocus(item)"
                @blur="blur(item)"
                @clear="clear(item)">
                <template slot="suffix">
                  <div class="chaiduo">
                    <u-button
                      type="error"
                      @click="materialDestack(item)"
                      :disabled="submitLoading || searchLoading || barcode == item.barcode"
                      >拆垛</u-button
                    >
                  </div>
                </template>
              </u-input>
            </div>
            <div class="btn">
              <u-button type="primary" @click="handleReturnOffShelf(item)" :disabled="submitLoading || searchLoading"
                >下架退货</u-button
              >
            </div>
          </div>
          <div class="empty" v-if="stockList.length == 0">请扫描储位编码，查询相关数据</div>
        </div>
      </div>
    </u-popup>
    <u-toast ref="uToast"></u-toast>
  </div>
</template>

<script>
import { request } from '@/net/request'
import ipConfig from '@/net/ipConfig'
import { showToast, showLoading, hideLoading, togglePullDownRefresh } from '@/utils/index'
const API_URL = {
  findPurchaseRejectItemInfo: 'pdaData/PurchaseReturnsRemoveFromTheShelves/findPurchaseRejectItemInfo',
  acceptPurchaseRejectItemInfo: 'pdaData/PurchaseReturnsRemoveFromTheShelves/acceptPurchaseRejectItemInfo',
  purchaseRejectItemCommit: 'pdaData/PurchaseReturnsRemoveFromTheShelves/purchaseRejectItemCommit',
  materialDestack: 'pdaData/PurchaseReturnsRemoveFromTheShelves/materialDestack',
}
export default {
  data() {
    return {
      ip: ipConfig.getIP(),
      account: ipConfig.getAccount(),
      order: '',
      orders: [],
      showUp: false,
      currentRow: {},
      locationCode: '',
      stockList: [],
      initLoading: false,
      searchLoading: false,
      submitLoading: false,
      barcode: '',
    }
  },
  onLoad(options) {
    this.order = options.order
  },
  mounted() {
    this.getData()
  },
  onShow() {
    uni.$on('scancodedate', data => {
      if (!this.showUp) return this.showToastLong('请先点击下架，再进行扫码', 'error')
      let value = data.code.trim()
      this.locationCode = value
      if (value) return this.getStockListByLocationCode(value)
      this.showToastLong('扫码内容无效', 'error')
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
    async getData(isRefresh = false) {
      if (this.initLoading) return
      this.initLoading = true
      if (!isRefresh) showLoading()
      try {
        const res = await request({
          url: API_URL.findPurchaseRejectItemInfo,
          ip: this.ip,
          data: {
            order: this.order,
          },
        })
        const { code, message, data } = res.data
        if (code == 200) {
          this.orders = data
          if (data.length == 0) {
            this.showToastLong('全部完成', 'success')
            setTimeout(() => {
              uni.navigateBack({
                delta: 1,
              })
            }, 1000)
            return
          }
          if (isRefresh) {
            this.showToastLong('刷新成功', 'success')
          }
        } else {
          this.orders = []
          this.showToastLong(message || '请求失败', 'error')
        }
      } catch (err) {
        this.orders = []
        this.showToastLong(err.errMsg || '请求失败', 'error')
      } finally {
        hideLoading()
        if (isRefresh) uni.stopPullDownRefresh()
        setTimeout(() => {
          this.initLoading = false
        }, 1000)
      }
    },
    handleItem(row) {
      if (this.initLoading || this.searchLoading || this.submitLoading) return
      this.currentRow = row
      this.showUp = true
      togglePullDownRefresh(false)
    },
    close() {
      this.getData()
      this.showUp = false
      this.locationCode = ''
      this.stockList = []
      togglePullDownRefresh(true)
    },
    async getStockListByLocationCode(locationCode) {
      locationCode = locationCode.trim()
      if (!locationCode) return this.showToastLong('储位信息不能为空', 'error')
      if (this.searchLoading) return
      this.searchLoading = true
      showLoading('查询中...')
      try {
        let params = {
          locationCode: locationCode,
          materialCode: this.currentRow.materialCode,
          id: this.currentRow.id,
        }
        const res = await request({
          url: API_URL.acceptPurchaseRejectItemInfo,
          ip: this.ip,
          data: JSON.stringify(params),
        })
        const { code, message, data } = res.data
        if (code == 200) {
          this.stockList = data.map(item => {
            return {
              ...item,
              number: item.availableNumber,
            }
          })
        } else {
          this.stockList = []
          this.showToastLong(message || '请求失败', 'error')
        }
      } catch (err) {
        this.stockList = []
        this.showToastLong(err.errMsg || '请求失败', 'error')
      } finally {
        hideLoading()
        setTimeout(() => {
          this.searchLoading = false
        }, 1000)
      }
    },
    async handleReturnOffShelf(item) {
      if (this.submitLoading || this.searchLoading) return
      this.submitLoading = true
      showLoading('下架退货中...')
      try {
        let params = {
          barcode: item.barcode,
          id: this.currentRow.id,
          locationCode: this.locationCode,
          account: this.account,
        }
        const res = await request({
          url: API_URL.purchaseRejectItemCommit,
          ip: this.ip,
          data: JSON.stringify(params),
        })
        const { code, message } = res.data
        if (code == 200) {
          await this.getStockListByLocationCode(this.locationCode)
          this.showToastLong(message || '退货下架成功', 'success')
        } else {
          this.showToastLong(message || '退货退货下架失败', 'error')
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
    async materialDestack(item) {
      if (this.submitLoading || this.searchLoading) return
      this.submitLoading = true
      showLoading('拆垛中...')
      try {
        let params = {
          id: item.id,
          number: item.number,
          account: this.account,
        }
        const res = await request({
          url: API_URL.materialDestack,
          ip: this.ip,
          data: JSON.stringify(params),
        })
        const { code, message } = res.data
        if (code == 200) {
          await this.getStockListByLocationCode(this.locationCode)
          this.showToastLong(message || '拆垛成功', 'success')
        } else {
          this.showToastLong(message || '拆垛失败', 'error')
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
    clear(item) {
      item.number = ''
      this.barcode = ''
      this.$nextTick(() => {
        this.barcode = item.barcode
      })
    },
    blur(item) {
      this.barcode = ''
      this.checkAndFixRemain(item)
    },
    inputFocus(item) {
      this.barcode = item.barcode
    },
    checkAndFixRemain(item) {
      let { number, availableNumber } = item
      number = Number(number)
      availableNumber = Number(availableNumber)
      if (number <= 0 || number > availableNumber) {
        this.$refs.uToast.show({
          message: '数量填写异常，已自动更正为最大可提交数量',
          type: 'error',
        })
        item.number = availableNumber
        return false
      } else {
        return true
      }
    },
  },
}
</script>

<style scoped lang="scss">
.index {
  position: relative;
  background-color: #ddd;
  box-sizing: border-box;
  width: 100%;

  .card {
    position: relative;

    .btn {
      position: absolute;
      right: 32rpx;
      top: 50%;
      transform: translateY(-50%);
    }
  }
}

.popup-header {
  position: sticky;
  top: 0;
  max-height: 380rpx;
  background-color: transparent;
  padding-left: 36rpx;
  padding-right: 72rpx;
  padding-top: 36rpx;
  padding-bottom: 36rpx;
  box-sizing: border-box;
  font-size: 28rpx;
  /* 确保标题在内容之上 */
}

.wrap {
  position: relative;
  margin-top: 12rpx;
  height: 70vh;
  box-sizing: border-box;
  overflow: hidden;
}

.popup-body {
  position: absolute;
  width: 100%;
  height: 70vh;
  /* 根据需要设置最大高度 */
  overflow-y: auto;
  background-color: #ddd;
  /* 允许垂直滚动 */
}

.card2 {
  position: relative;
  box-sizing: border-box;
  background-color: white;
  color: #999;
  padding: 16rpx;
  margin-bottom: 36rpx;

  .row {
    position: relative;
    display: flex;
    flex-direction: row;
    column-gap: 12rpx;
  }
  .btn {
    position: absolute;
    right: 16rpx;
    top: 18rpx;
  }
  .chaiduo {
    position: relative;
    padding-left: 112rpx;
  }
}
</style>
