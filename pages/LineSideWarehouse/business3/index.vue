<template>
  <view class="index">
    <view class="detail_title">垫板信息</view>
    <view class="detail_content">
      <view class="detail_row" style="padding-right: 8px" @click="show = true">
        <view class="detail_name">垫板类型</view>
        <view class="detail_value">
          {{ materialName }}
          <span v-show="materialCode">|</span>
          {{ materialCode }}
          <u-icon
            name="arrow-right"
            size="22"
            style="position: absolute; top: 50%; transform: translateY(-50%); right: 12px"></u-icon>
        </view>
      </view>
      <u-divider :hairline="true"></u-divider>
      <view class="detail_row">
        <view class="detail_name">垫板张数</view>
        <view class="detail_value">
          <u-input
            border="none"
            v-model="num"
            type="number"
            :focus="focusFlag"
            style="height: 44px; text-align: right; background: #fffbde"
            @blur="blur">
          </u-input>
        </view>
      </view>
    </view>

    <view class="detail_title">入库站点</view>
    <view class="detail_content">
      <view class="detail_row" style="padding-right: 8px" @click="showSite = true">
        <view class="detail_name">入库站点</view>
        <view class="detail_value">
          {{ siteCode }}
          <u-icon
            name="arrow-right"
            size="22"
            style="position: absolute; top: 50%; transform: translateY(-50%); right: 12px"></u-icon>
        </view>
      </view>
    </view>

    <view class="operate">
      <view class="operate_reset">
        <u-button text="重置" :plain="true" shape="circle" @click="reset"></u-button>
      </view>
      <view class="operate_confirm">
        <u-button text="入库" type="primary" shape="circle" @click="inEmptyBoard" :disabled="submitLoading"></u-button>
      </view>
    </view>

    <u-picker :show="show" :columns="columns" @cancel="close" @confirm="confirm" keyName="materialName"></u-picker>
    <u-picker :show="showSite" :columns="columnSite" @cancel="close" @confirm="confirmSite" keyName="siteCode">
    </u-picker>
    <u-toast ref="uToast"></u-toast>
  </view>
</template>

<script>
import { request } from '@/net/request.js'
import ipConfig from '@/net/ipConfig'

// ===================== 接口统一管理（提取到外部）=====================
const API = {
  MATERIAL_LIST: 'pdaData/ManuallyOperateBusiness/findDbMaterialList',
  SITE_LIST: 'pda/findInboundSite',
  IN_EMPTY_BOARD: 'line/inEmptyBoard',
}
import { pageScrollToZero, showToast, showLoading, hideLoading } from '@/utils/index'
export default {
  data() {
    return {
      ip: '',
      account: '',
      materialCode: '',
      materialName: '',
      show: false,
      columns: [],
      num: '',
      siteCode: '4001',
      showSite: false,
      columnSite: [],
      focusFlag: false,
      submitLoading: false,
    }
  },
  onLoad() {
    this.account = ipConfig.getAccount()
    this.ip = ipConfig.getIP()
  },
  mounted() {
    this.findDbMaterialList()
    this.getSiteList()
  },
  methods: {
    showToastLong(message, type = 'warning') {
      this.$refs.uToast.show({
        message,
        type: type,
      })
    },

    blur() {
      this.focusFlag = false
    },
    close() {
      this.show = false
      this.showSite = false
    },

    // ===================== 获取垫板类型 =====================
    async findDbMaterialList() {
      try {
        const res = await request({
          url: API.MATERIAL_LIST,
          ip: this.ip,
        })
        const { code, message, data } = res.data
        if (code == 200) {
          this.columns = [data]
        } else {
          this.columns = []
          this.showToastLong(message || '获取垫板类型失败', 'error')
        }
      } catch (error) {
        this.showToastLong(error.errMsg || '请求失败', 'error')
      }
    },

    confirm(val) {
      const obj = val.value[0]
      this.materialCode = obj.materialCode
      this.materialName = obj.materialName
      this.show = false
      this.focusFlag = true
    },

    // ===================== 获取入库站点 =====================
    async getSiteList() {
      try {
        const res = await request({
          url: API.SITE_LIST,
          ip: this.ip,
        })
        const { code, data, message } = res.data
        if (code === 200) {
          this.columnSite = [data]
        } else {
          this.showToastLong(message || '获取站点失败', 'error')
        }
      } catch (error) {
        this.showToastLong(error.errMsg || '请求失败', 'error')
      }
    },

    confirmSite(val) {
      this.siteCode = val.value[0].siteCode
      this.showSite = false
    },

    // ===================== 垫板入库 =====================
    async inEmptyBoard() {
      if (!this.materialCode) {
        this.showToastLong('请选择垫板类型', 'error')
        return
      }
      if (!this.num || this.num <= 0) {
        this.showToastLong('入库数量必须大于0', 'error')
        return
      }

      const params = {
        materialCode: this.materialCode,
        num: this.num,
        account: this.account,
        siteCode: this.siteCode,
      }
      if (this.submitLoading) return
      this.submitLoading = true
      showLoading('入库中...')
      try {
        const res = await request({
          url: API.IN_EMPTY_BOARD,
          data: JSON.stringify(params),
          ip: this.ip,
        })

        const { code, message } = res.data
        if (code === 200) {
          this.showToastLong(message, 'success')
          this.reset()
        } else {
          this.showToastLong(message, 'error')
        }
      } catch (error) {
        this.showToastLong(error.errMsg || '入库失败', 'error')
      } finally {
        hideLoading()
        setTimeout(() => {
          this.submitLoading = false
        }, 1000)
      }
    },

    // ===================== 重置 =====================
    reset() {
      this.num = ''
      this.siteCode = '4001'
      this.materialCode = ''
      this.materialName = ''
    },
  },
}
</script>

<style scoped lang="scss"></style>
