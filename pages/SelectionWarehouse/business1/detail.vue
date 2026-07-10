<template>
  <view class="index">
    <div class="barcodeInfo">
      <div class="title">配料垛信息</div>
      <div class="row_info">车间名称：{{ barcodeInfo.workShopName }}</div>
      <div class="row_info">
        领料单号：<span>{{ barcodeInfo.orderCode }}</span>
      </div>
      <div class="row_info">
        托盘编号：<span>{{ barcodeInfo.barcode }}</span>
      </div>
      <div class="row_info">
        托盘总数：<span>{{ quantity }}</span>
      </div>
      <div class="statices">{{ finishQuantity }}/{{ totalQuantity }}</div>
    </div>
    <u-radio-group v-model="palletMaterialId" placement="column">
      <div class="card" v-for="item in manualPalletMaterialEntitieList" :key="item.palletMaterialId">
        <div class="row">
          <u-radio
            :label="item.palletMaterialId"
            :name="item.palletMaterialId"
            iconSize="20"
            size="24"
            activeColor="#00492D"
            labelSize="0"
            v-show="item.state == '0' || item.state == '1'">
          </u-radio>
          <span>分拣序号:{{ item.pickingSeq }}</span>
          <div style="margin-left: 16rpx">
            物料-总库存数:<span style="font-size: 32rpx; font-weight: 700; color: #f9ae3d">{{
              item.inventoryTotalQty
            }}</span>
          </div>
          <div class="tongJi">{{ item.pickedNum }}/{{ item.pickingNum }}</div>
        </div>
        <div class="row">物料名称：{{ item.materialName }}</div>
        <div class="row">物料编码：{{ item.materialCode }}</div>
        <div class="row">物料批次：{{ item.materialBatch }}</div>
        <div class="row">物料规格：{{ item.materialSpec }}</div>
        <div class="row">推荐储位：{{ item.recommendStorage }}</div>
        <div class="row" style="width: 70%" v-if="item.state == '1' || item.state == '0'">
          货位：
          <u-input
            placeholder="请扫码"
            v-model="item.SpaceCode"
            :disabled="limit || item.state == '2'"
            style="height: 36px">
          </u-input>
        </div>
        <div class="row" v-else>货位：{{ item.storageSpaceCode }}</div>
        <div class="button" v-show="item.state == '0' || item.state == '1'">
          <u-button
            type="primary"
            v-if="!initLoading && !submitLoading"
            :disabled="initLoading || submitLoading"
            @click="pickShelves(item)"
            style="padding-left: 28px; padding-right: 28px"
            >提交
          </u-button>
        </div>
      </div>
    </u-radio-group>
    <div class="operate" v-show="showOperate && !submitLoading && !initLoading">
      <u-button type="primary" text="托盘出库" @click="shelvesCacheWarehouse"> </u-button>
    </div>
    <u-toast ref="uToast"></u-toast>
  </view>
</template>

<script>
import { request } from '@/net/request.js'
import ipConfig from '@/net/ipConfig'
const API_URL = {
  FindIncompletePickingList: 'pda/manual/FindIncompletePickingList',
  findLockingMaterial: 'pda/manual/findLockingMaterial',
  pickShelves: 'pda/manual/pickShelves',
  shelvesCacheWarehouse: 'pda/manual/shelvesCacheWarehouse',
}
export default {
  data() {
    return {
      limit: false,
      account: '',
      ip: '',
      barcodeInfo: {},
      quantity: '',
      manualPalletMaterialEntitieList: [],
      palletMaterialId: '',
      totalQuantity: '',
      finishQuantity: '',
      showOperate: false,
      initLoading: false,
      submitLoading: false,
    }
  },
  onLoad() {
    //权限
    const type = ipConfig.getType()
    this.limit = type != '1'
    this.account = ipConfig.getAccount()
    this.ip = ipConfig.getIP()
    let barcodeInfo = uni.getStorageSync('SelectionWarehouse1-1')
    if (barcodeInfo) {
      this.barcodeInfo = JSON.parse(barcodeInfo)
      this.totalQuantity = this.barcodeInfo.totalQuantity
      this.finishQuantity = this.barcodeInfo.finishQuantity
    }
  },
  onShow() {
    uni.$off('scancodedate')
    uni.$on('scancodedate', data => {
      let code = data.code.trim()
      if (code) {
        const target = this.manualPalletMaterialEntitieList.find(item => item.palletMaterialId == this.palletMaterialId)
        if (target) {
          if (target.recommendStorage != code) {
            return this.showToastLong('请扫描推荐储位', 'error')
          }
          target.SpaceCode = code
        } else {
          this.showToastLong('请先选择数据', 'error')
        }
      } else {
        this.showToastLong('扫码内容为空', 'error')
      }
    })
  },
  onHide() {
    uni.$off('scancodedate')
  },
  onUnload() {
    uni.$off('scancodedate')
    uni.removeStorageSync('SelectionWarehouse1-1')
  },
  onPullDownRefresh() {
    this.findLockingMaterial(true)
  },
  mounted() {
    this.findLockingMaterial(false)
  },
  methods: {
    showToastLong(message, type = 'warning') {
      this.$refs.uToast.show({
        message,
        type: type,
      })
    },
    showLoading(title = '加载中...') {
      uni.showLoading({
        title,
        mask: true,
      })
    },
    hideLoading() {
      uni.hideLoading()
    },
    async findLockingMaterial(isRefresh = false) {
      this.showOperate = false
      let { barcode } = this.barcodeInfo
      if (this.initLoading) return
      this.initLoading = true
      if (!isRefresh) this.showLoading()
      try {
        const res = await request({
          url: API_URL.findLockingMaterial,
          ip: this.ip,
          data: JSON.stringify({
            barcode: barcode,
          }),
        })
        const { code, data, message } = res.data
        if (code == 200) {
          let { quantity, manualPalletMaterialEntitieList } = data
          this.quantity = quantity
          this.manualPalletMaterialEntitieList = manualPalletMaterialEntitieList.map(item => ({
            ...item,
            SpaceCode: '',
          }))
          const result = manualPalletMaterialEntitieList.find(item => item.state == '0' || item.state == '1') || null
          if (result) {
            this.palletMaterialId = result.palletMaterialId
          } else {
            this.showOperate = true
          }

          if (isRefresh) this.showToastLong('刷新成功', 'success')
        } else {
          this.manualPalletMaterialEntitieList = []
          this.showToastLong(message || '请求失败', 'error')
        }
      } catch (error) {
        this.manualPalletMaterialEntitieList = []
        this.showToastLong(error.errMsg || '请求失败', 'error')
      } finally {
        this.hideLoading()
        if (isRefresh) {
          uni.stopPullDownRefresh()
        }
        setTimeout(() => {
          this.initLoading = false
        }, 1000)
      }
    },
    async pickShelves(item) {
      if (!item.SpaceCode) return this.showToastLong('请先扫码再提交', 'error')
      if (this.submitLoading || this.initLoading) return
      this.submitLoading = true
      this.showLoading('提交中...')
      try {
        let params = {
          ...item,
          barcode: this.barcodeInfo.barcode,
          account: this.account,
          storageSpaceCode: item.SpaceCode,
        }
        const res = await request({
          url: API_URL.pickShelves,
          ip: this.ip,
          data: JSON.stringify(params),
        })
        const { code, data, message } = res.data
        if (code == 200) {
          this.palletMaterialId = ''
          await this.findLockingMaterial(false)
          this.update()
          this.showToastLong(message || '提交成功', 'success')
        } else {
          this.showToastLong(message || '提交失败', 'error')
        }
      } catch (error) {
        this.showToastLong(error.errMsg || '提交失败', 'error')
      } finally {
        this.hideLoading()
        setTimeout(() => {
          this.submitLoading = false
        }, 1000)
      }
    },
    async update() {
      try {
        const res = await request({
          url: API_URL.FindIncompletePickingList,
          ip: this.ip,
          data: JSON.stringify({
            orderCode: this.barcodeInfo.orderCode,
          }),
        })
        const { code, data, message } = res.data
        if (code == 200) {
          if (data.length > 0) {
            this.totalQuantity = data[0].totalQuantity
            this.finishQuantity = data[0].finishQuantity
          } else {
            this.showToastLong(message || `订单${this.barcodeInfo.orderCode}信息未查询到`, 'error')
          }
        } else {
          this.showToastLong(message || '加载失败', 'error')
        }
      } catch (error) {
        this.showToastLong(error.errMsg || '请求失败', 'error')
      } finally {
      }
    },
    async shelvesCacheWarehouse() {
      if (this.submitLoading) return
      this.submitLoading = true
      this.showLoading('提交中...')
      try {
        const params = {
          barcode: this.barcodeInfo.barcode,
          account: this.account,
        }
        const res = await request({
          url: API_URL.shelvesCacheWarehouse,
          ip: this.ip,
          data: JSON.stringify(params),
        })
        const { code, message } = res.data
        if (code == 200) {
          this.showOperate = false
          this.showToastLong(message || '上架成功', 'success')
          setTimeout(() => {
            uni.navigateBack({
              delta: 1,
            })
          }, 2000)
        }
      } catch (error) {
        this.showToastLong(error.errMsg || '上架失败', 'error')
      } finally {
        this.hideLoading()
        setTimeout(() => {
          this.submitLoading = false
        }, 1000)
      }
    },
  },
}
</script>

<style scoped lang="scss">
.index {
  position: relative;
  height: 100%;
  box-sizing: border-box;
  background-color: #ddd;
  padding-top: 268rpx;
  padding-bottom: 176rpx;
  .barcodeInfo {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    background: #ffffff;
    padding: 20rpx 24rpx;
    margin-bottom: 20rpx;
    font-size: 26rpx;
    line-height: 1.3;
    height: 256rpx;
    box-sizing: border-box;
    z-index: 99;

    .title {
      font-size: 28rpx;
      font-weight: bold;
      color: #00492d;
      margin-bottom: 16rpx;
      border-left: 6rpx solid #00492d;
      padding-left: 12rpx;
    }

    .row_info {
      display: flex;
      color: #333;
      margin-bottom: 8rpx;

      span {
        color: #666;
        margin-left: 8rpx;
        font-weight: 500;
      }
    }

    .statices {
      position: absolute;
      right: 32rpx;
      color: #f1a532;
      font-size: 40rpx;
      top: 20rpx;
      font-weight: 700;
    }
  }

  .card {
    .row {
      display: flex;
      flex-direction: row;
      align-items: center;
    }

    .radio {
      width: 32px !important;
    }

    .tongJi {
      position: absolute;
      right: 16px;
      color: red;
      font-size: 16px;
    }

    .button {
      position: absolute;
      right: 16rpx;
      top: 50%;
      transform: translateY(-50%);
    }
  }
  .operate {
    position: fixed;
    width: 100%;
    bottom: 0;
    box-sizing: border-box;
    display: flex;
    flex-direction: row;
    z-index: 99;
    background-color: white;
    height: 168rpx;
  }
}
</style>
