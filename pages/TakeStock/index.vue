<template>
  <view>
    <view class="index">
      <view class="card" v-for="item in orders" :key="item.id">
        <view class="row" style="color: #333">储位编码：{{ item.storageSpaceCode }}</view>
        <view class="row">物料编码：{{ item.materialCode }}</view>
        <view class="row">物料名称：{{ item.materialName }}</view>
        <view class="row">库存张数：{{ item.materialQty }}</view>
        <view class="button">
          <u-button @click="toDetail(item)" type="primary" icon="order" :disabled="initLoading">盘点</u-button>
        </view>
      </view>
    </view>
    <u-toast ref="uToast"></u-toast>
  </view>
</template>

<script>
import { request } from '@/net/request.js'
import ipConfig from '@/net/ipConfig'
const API_URL = {
  panDianInfo: 'pdaData/panDianInfo',
}
import { pageScrollToZero } from '@/utils/index'
export default {
  data() {
    return {
      userAccount: ipConfig.getAccount(),
      baseIp: ipConfig.getIP(),
      orders: [],
      isReady: false,
      initLoading: false,
    }
  },
  onShow() {
    if (this.isReady) {
      pageScrollToZero()
      this.getTaskList()
    }
  },
  mounted() {
    this.isReady = true
    this.getTaskList()
  },
  onPullDownRefresh() {
    this.getTaskList(true)
  },
  methods: {
    showToastLong(message, type = 'warning') {
      this.$refs.uToast.show({
        message,
        type: type,
      })
    },
    async getTaskList(isRefresh = false) {
      if (this.initLoading) return
      this.initLoading = true
      try {
        const res = await request({
          url: API_URL.panDianInfo,
          ip: this.baseIp,
        })

        const { code, data, message } = res.data
        if (code == 200) {
          this.orders = data
          if (!data.length) {
            this.showToastLong('没有盘点任务', 'error')
          }
          if (isRefresh) this.showToastLong('更新成功', 'success')
        } else {
          this.orders = []
          this.showToastLong(message, 'error')
        }
      } catch (err) {
        this.orders = []
        this.showToastLong(err.errMsg || '请求失败', 'error')
      } finally {
        // 如果是下拉刷新，关闭刷新状态
        if (isRefresh) {
          uni.stopPullDownRefresh()
        }
        setTimeout(() => {
          this.initLoading = false
        }, 500)
      }
    },

    toDetail(item) {
      if (this.initLoading) return
      uni.setStorage({
        key: 'TakeStock1-1',
        data: JSON.stringify(item),
        success: () => {
          uni.navigateTo({
            url: '/pages/TakeStock/detail',
          })
        },
      })
    },
  },
}
</script>

<style scoped lang="scss">
.index {
  position: relative;
  width: 100%;

  .button {
    position: absolute;
    right: 16px;
    top: 50%;
    transform: translateY(-50%);
  }

  ::v-deep .u-tag--mini {
    height: 18px !important;
    line-height: 18px !important;
    padding-left: 10px;
    padding-right: 10px;
  }
}
</style>
