<template>
  <div class="index" :class="{ 'no-scroll': showPopup }">
    <div class="search">
      <div style="position: relative; display: flex; flex-direction: row">
        <u-input
          placeholder="请扫物料编码"
          border="surround"
          v-model="materialCode"
          @confirm="confirmCondition1"
          clearable>
        </u-input>
        <u-input
          placeholder="请输入工厂"
          border="surround"
          v-model="factory"
          @confirm="fetchData(false)"
          :focus="focusFlag"
          clearable
          @blur="blur">
          <template slot="suffix">
            <u-button text="查询" type="primary" @click="fetchData(false)" :disabled="searchLoading || submitLoading">
            </u-button>
          </template>
        </u-input>
      </div>
    </div>

    <div v-for="item in list" :key="item.id" class="card">
      <div class="row" style="color: #333; font-weight: 500">
        {{ item.barcode }}
      </div>
      <div class="row">{{ item.materialName }}/{{ item.materialCode }}</div>
      <div class="row">物料批次：{{ item.materialBatch }}</div>
      <div class="row">所在储区：{{ item.storageName }}</div>
      <div class="row">所在储位：{{ item.storageSpaceCode }}</div>
      <div class="row">
        <div>所在工厂：{{ item.factory | factoryName }}</div>
        <div>物料张数：{{ item.materialQty }}</div>
      </div>
      <div class="button">
        <u-button type="warning" @click="toDetail(item)" icon="arrow-upward" :disabled="submitLoading || searchLoading">
          出库
        </u-button>
      </div>
    </div>
    <!-- 出库弹窗 -->
    <u-popup :show="showPopup" @close="close" mode="bottom" closeable>
      <view class="submitTip">
        <view class="tip_row">物料名称：{{ info.materialName }}</view>
        <div class="tip_row">物料编码： {{ info.materialCode }}</div>
        <view class="tip_row">物料批次：{{ info.materialBatch }}</view>
        <view class="tip_row">物料张数：{{ info.materialQty }}</view>
        <view class="tip_row">出库站点：{{ site }}</view>
        <view class="tip_row">
          <u-button
            type="primary"
            shape="circle"
            @click="PlateMaterialRemovedOutArea"
            :disabled="submitLoading || searchLoading"
            >确认出库</u-button
          >
        </view>
      </view>
    </u-popup>
    <u-toast ref="uToast"></u-toast>
  </div>
</template>

<script>
import { request } from '@/net/request.js'
import ipConfig from '@/net/ipConfig'
import { showLoading, hideLoading } from '@/utils/index.js'
// 接口路径统一提取
const API_URL = {
  findPlateMaterialStockList: 'pdaData/ManuallyOperateAreaBusiness/findPlateMaterialStockList',
  PlateMaterialRemovedOutArea: 'pdaData/ManuallyOperateAreaBusiness/PlateMaterialRemovedOutArea',
}

export default {
  data() {
    return {
      account: '',
      ip: '',
      factory: '',
      materialCode: '',
      list: [],
      focusFlag: false,
      site: '4003',
      showPopup: false,
      info: {},
      searchLoading: false,
      submitLoading: false,
    }
  },
  onShow() {
    this.account = ipConfig.getAccount()
    this.ip = ipConfig.getIP()
    uni.$off('scancodedate')
    uni.$on('scancodedate', data => {
      this.materialCode = data.code.trim()
      this.fetchData(false)
    })
  },
  mounted() {
    this.fetchData(false)
  },
  onHide() {
    uni.$off('scancodedate')
  },
  onUnload() {
    uni.$off('scancodedate')
  },
  onPullDownRefresh() {
    this.fetchData(true)
  },
  methods: {
    showToastLong(message, type = 'warning') {
      this.$refs.uToast.show({
        message,
        type: type,
      })
    },
    togglePullDownRefresh(flag) {
      const pages = getCurrentPages()
      const page = pages[pages.length - 1]
      const currentWebview = page.$getAppWebview()
      currentWebview.setStyle({
        pullToRefresh: {
          support: flag,
          style: plus.os.name === 'Android' ? 'circle' : 'default',
        },
      })
    },
    showToast(title, icon = 'error') {
      uni.showToast({
        title,
        icon,
      })
    },
    async fetchData(isRefresh = false) {
      if (this.searchLoading) return
      this.searchLoading = true
      if (!isRefresh) showLoading()
      try {
        const params = {
          materialCode: this.materialCode,
          factory: this.factory,
        }
        const res = await request({
          url: API_URL.findPlateMaterialStockList,
          ip: this.ip,
          data: JSON.stringify(params),
        })

        const { code, data, message } = res.data
        if (code === 200) {
          this.list = data
          this.showToastLong(message || '请求成功', 'success')
        } else {
          this.list = []
          this.showToastLong(message || '请求失败', 'error')
        }
      } catch (error) {
        this.list = []
        this.showToastLong(error.errMsg || '请求失败', 'error')
      } finally {
        hideLoading()
        uni.stopPullDownRefresh()
        setTimeout(() => {
          this.searchLoading = false
        }, 500)
      }
    },
    toDetail(order) {
      if (this.searchLoading || this.submitLoading) return
      this.info = order
      this.showPopup = true
      this.togglePullDownRefresh(false)
    },
    async PlateMaterialRemovedOutArea() {
      if (this.submitLoading) return
      this.submitLoading = true
      showLoading('出库中...')
      try {
        const params = {
          id: this.info.id,
          barcode: this.info.barcode,
          account: this.account,
          site: this.site,
        }
        const res = await request({
          url: API_URL.PlateMaterialRemovedOutArea,
          ip: this.ip,
          data: JSON.stringify(params),
        })

        const { code, data, message } = res.data
        if (code == 200) {
          await this.fetchData(false)
          this.showToastLong(message || '出库成功', 'success')
          this.info = {}
          this.showPopup = false
        } else {
          this.showToastLong(message || '出库失败', 'error')
        }
      } catch (error) {
        this.showToastLong(error.errMsg || '出库失败', 'error')
      } finally {
        hideLoading()
        setTimeout(() => {
          this.submitLoading = false
        }, 500)
      }
    },

    confirmCondition1() {
      this.focusFlag = true
    },
    blur() {
      this.focusFlag = false
    },
    close() {
      this.showPopup = false
      this.togglePullDownRefresh(true)
    },
  },
}
</script>

<style scoped lang="scss">
.index {
  position: relative;
  box-sizing: border-box;
  padding-top: 112rpx;
  width: 100%;

  .button {
    position: absolute;
    right: 16px;
    top: 50%;
    transform: translateY(-50%);
  }
}
</style>
