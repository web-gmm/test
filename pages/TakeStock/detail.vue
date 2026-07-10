<template>
  <view class="index">
    <view>
      <u-notice-bar text="请扫储位编码"></u-notice-bar>
    </view>
    <view class="detail_title">盘点信息</view>
    <view class="detail_content">
      <view class="detail_row">
        <view class="detail_name">储位编码</view>
        <view class="detail_value">
          <u-input
            :placeholder="`${info.storageSpaceCode}`"
            border="none"
            v-model="storageSpaceCode"
            style="height: 44px; text-align: right"
            clearable
            :disabled="limit"></u-input>
        </view>
      </view>
      <view class="detail_row" style="padding-right: 8px">
        <view class="detail_name">物料名称</view>
        <view class="detail_value">{{ info.materialName }}</view>
      </view>
      <u-divider :hairline="true"></u-divider>
      <view class="detail_row">
        <view class="detail_name">物料编码</view>
        <view class="detail_value">{{ info.materialCode }}</view>
      </view>
      <u-divider :hairline="true"></u-divider>
      <view class="detail_row">
        <view class="detail_name">库存张数</view>
        <view class="detail_value">{{ info.materialQty }}</view>
      </view>
      <u-divider :hairline="true"></u-divider>
      <view class="detail_row">
        <view class="detail_name">盘点张数</view>
        <view class="detail_value">
          <u-input
            placeholder="请输入盘点张数"
            border="none"
            v-model="InventoryQty"
            style="height: 44px; text-align: right"
            type="number"
            focus></u-input>
        </view>
      </view>
    </view>
    <view class="operate">
      <view class="operate_reset" @click="submitStock('normal')">
        <u-button
          text="盘点"
          shape="circle"
          type="primary"
          :disabled="submitLoading"
          v-show="!submitLoading"></u-button>
      </view>
      <!-- <view class="operate_confirm" @click="submitStock('exception')">
				<u-button text="差异记录" type="error" shape="circle"></u-button>
			</view> -->
    </view>
    <u-toast ref="uToast"></u-toast>
  </view>
</template>

<script>
import { request } from '@/net/request.js'
import ipConfig from '@/net/ipConfig'
// 接口地址统一管理
const API_URL = {
  normalConfirm: 'pdaData/normalConfirm',
  exceptionConfirm: 'pdaData/exceptionConfirm',
}
import { showLoading } from '@/utils/index.js'
export default {
  data() {
    return {
      account: '',
      ip: '',
      limit: true,
      info: {},
      InventoryQty: '',
      storageSpaceCode: '',
      submitLoading: false,
    }
  },
  onLoad() {
    this.ip = ipConfig.getIP()
    this.account = ipConfig.getAccount()
    this.limit = ipConfig.getType() != '1'
    // 读取缓存数据
    const info = uni.getStorageSync('TakeStock1-1')
    if (info) this.info = JSON.parse(info)
  },
  mounted() {
    uni.$on('scancodedate', this.handleScanCode)
  },
  methods: {
    showToastLong(message, type = 'warning') {
      this.$refs.uToast.show({
        message,
        type: type,
      })
    },
    // ==================== 扫码处理（含空值+重复判断） ====================
    handleScanCode(data) {
      let code = data.code.trim() || ''
      // 1. 扫码为空
      if (!code) {
        return this.showToastLong('扫码内容不能为空', 'error')
      }
      // 2. 重复扫码
      if (this.storageSpaceCode === code) {
        return this.showToastLong('请勿重复扫描同一储位码', 'error')
      }

      // 3. 正常赋值
      this.storageSpaceCode = code
    },

    // ==================== 统一提交 ====================
    async submitStock(type) {
      if (!this.storageSpaceCode) {
        return this.showToastLong('请先扫描储位编码', 'error')
      }
      const qty = Number(this.InventoryQty)
      if (!Number.isInteger(qty) || qty <= 0) {
        return this.showToastLong('请输入正确的盘点数量', 'error')
      }

      const params = {
        id: this.info.id,
        materialCode: this.info.materialCode,
        materialName: this.info.materialName,
        materialQty: this.info.materialQty,
        account: this.account,
        storageSpaceCode: this.storageSpaceCode,
        InventoryQty: qty,
      }
      if (this.submitLoading) return
      this.submitLoading = true
      showLoading('提交中...')

      try {
        const url = type === 'normal' ? API_URL.normalConfirm : API_URL.exceptionConfirm
        const res = await request({
          url,
          ip: this.ip,
          data: JSON.stringify(params),
        })

        const { code, message } = res.data
        if (code == 200) {
          this.showToastLong(message, 'success')
          setTimeout(() => {
            uni.navigateBack({
              delta: 1,
            })
          }, 1000)
        } else {
          this.showToastLong(message, 'error')
        }
      } catch (err) {
        this.showToastLong(err.errMsg || '提交失败', 'error')
      } finally {
        uni.hideLoading()
        setTimeout(() => {
          this.submitLoading = false
        }, 500)
      }
    },
  },
  onUnload() {
    uni.$off('scancodedate')
    uni.removeStorageSync('TakeStock1-1')
  },
  onHide() {
    uni.$off('scancodedate')
  },
}
</script>

<style scoped lang="scss">
.index {
  position: relative;
  box-sizing: border-box;
  background: #f2f4f8;
}
</style>
