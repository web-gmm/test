<template>
  <div>
    <u-toast ref="uToast"></u-toast>
    <view class="index">
      <div v-for="item in orders" :key="item.id" class="card">
        <div class="row">
          <div>订单编号：</div>
          <div>{{ item.orderNumber }}</div>
        </div>
        <div class="row">行号：{{ item.lineNumber }}</div>
        <div class="row">
          <div>{{ item.materialName }}</div>
        </div>
        <div class="row">
          <div>物料编码：</div>
          <div>{{ item.materialCode }}</div>
        </div>
        <div class="row">
          <div>物料批次：</div>
          <div>{{ item.materialBatch }}</div>
        </div>
        <div class="row">
          <div class="column">采购数量：{{ item.purchaseQuality }}</div>
          <div class="column">已接收数量：{{ item.actQuality }}</div>
        </div>
        <div class="row row2">
          <div class="column" @click="showPicker(item)">
            <u-input placeholder="请选择站点" border="surround" v-model="item.defineSite" disabled>
              <template slot="suffix">
                <u-button type="success" size="mini">选择站点</u-button>
              </template>
            </u-input>
          </div>
          <div class="column">
            <u-input
              placeholder="输入提交数量"
              border="surround"
              v-model="item.defineActQuality"
              @confirm="PurchaseInAreaInfoCommit(item)"
              confirmType="done"
              clearable>
            </u-input>
          </div>
        </div>

        <div class="btn">
          <u-button
            type="primary"
            icon="arrow-upward"
            @click="PurchaseInAreaInfoCommit(item)"
            :disabled="submitLoading || initLoading"
            >提交</u-button
          >
        </div>
      </div>
      <view class="empty" v-if="orders.length === 0">
        <text>暂无数据</text>
      </view>
    </view>
    <!-- 站点信息 -->
    <u-picker :show="showSite" :columns="columnSite" @cancel="close" @confirm="confirmSite" keyName="siteCode">
    </u-picker>
    <!-- 数量填写提示 -->
  </div>
</template>

<script>
import { request } from '@/net/request'
import ipConfig from '@/net/ipConfig'
import { showToast, showLoading, hideLoading, togglePullDownRefresh } from '@/utils/index'
const API_URL = {
  findPurchaseInAreaInfo: 'pdaData/findPurchaseInAreaInfo',
  PurchaseInAreaInfoCommit: 'pdaData/PurchaseInAreaInfoCommit',
  findInboundSite: 'pda/findInboundSite',
}
export default {
  data() {
    return {
      ip: ipConfig.getIP(),
      account: ipConfig.getAccount(),
      order: '',
      orders: [],
      currentRow: {},
      showSite: false,
      columnSite: [],
      initLoading: false,
      submitLoading: false,
    }
  },
  onLoad(options) {
    this.order = options.order
  },
  mounted() {
    this.getData()
    this.getSiteList()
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
          url: API_URL.findPurchaseInAreaInfo,
          ip: this.ip,
          data: {
            order: this.order,
          },
        })
        let { code, data, message } = res.data
        if (code == 200) {
          if (data.length == 0) {
            this.showToastLong('全部完成', 'success')
            setTimeout(() => {
              uni.navigateBack({
                delta: 1,
              })
            }, 1000)
            return
          }
          this.orders = data.map(item => ({
            ...item,
            defineSite: '4001',
            defineActQuality: Math.min(Number(item.purchaseQuality) - Number(item.actQuality), 40),
          }))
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
    async getSiteList() {
      try {
        const res = await request({
          url: API_URL.findInboundSite,
          ip: this.ip,
        })
        let { code, data, message } = res.data
        if (code == 200) {
          this.columnSite = [data]
        } else {
          this.columnSite = []
          this.showToastLong(message || '请求失败', 'error')
        }
      } catch (err) {
        this.columnSite = []
        this.showToastLong(err.errMsg || '请求失败', 'error')
      }
    },
    close() {
      this.showSite = false
      togglePullDownRefresh(true)
    },
    showPicker(row) {
      this.currentRow = row
      this.showSite = true
      togglePullDownRefresh(false)
    },
    confirmSite(val) {
      this.currentRow.defineSite = val.value[0].siteCode
      this.showSite = false
    },
    checkAndFixRemain(item) {
      const { purchaseQuality, actQuality, defineActQuality } = item
      const pq = Number(purchaseQuality),
        aq = Number(actQuality),
        daq = Number(defineActQuality)
      const remain = pq - aq
      if (daq <= 0 || daq > remain || daq > 40) {
        this.$refs.uToast.show({
          message: '数量填写异常，已自动更正为最大可提交数量',
          type: 'error',
        })
        item.defineActQuality = Math.min(remain, 40)
        return false
      } else {
        return true
      }
    },
    async PurchaseInAreaInfoCommit(item) {
      if (!this.checkAndFixRemain(item)) return
      if (this.submitLoading || this.initLoading) return
      this.submitLoading = true
      showLoading('入库中...')
      try {
        let params = {
          ...item,
          account: this.account,
          actQuality: item.defineActQuality,
          site: item.defineSite,
        }
        const res = await request({
          url: API_URL.PurchaseInAreaInfoCommit,
          ip: this.ip,
          data: JSON.stringify(params),
        })
        let { code, message } = res.data
        if (code == 200) {
          await this.getData(false)
          this.showToastLong(message || '入库成功', 'success')
        } else {
          this.showToastLong(message || '入库失败', 'error')
        }
      } catch (err) {
        this.showToastLong(err.errMsg || '入库失败', 'error')
      } finally {
        hideLoading()
        setTimeout(() => {
          this.submitLoading = false
        }, 500)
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
    .row {
      position: relative;
      display: flex;
      flex-direction: row;

      .column {
        flex: 1;
      }
    }

    .row2 {
      position: relative;
      margin-top: 12rpx;
      margin-bottom: 12rpx;
      column-gap: 24rpx;

      .u-input {
        height: 36px !important;
      }

      .column {
        flex: 1;
      }
    }

    .btn {
      position: absolute;
      top: 50%;
      transform: translateY(-50%);
      right: 12rpx;
    }
  }
}
</style>
