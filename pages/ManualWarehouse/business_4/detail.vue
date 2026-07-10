<template>
  <view class="index">
    <div class="wrap">
      <div>
        <u-notice-bar text="请扫入储位编码"></u-notice-bar>
      </div>
      <div class="content">
        <div class="detail_content">
          <div class="detail_row" style="padding-right: 8px">
            <div class="detail_name">物料名称</div>
            <div class="detail_value">
              {{ codeInfo.materialName }}
            </div>
          </div>
          <u-divider :hairline="true"></u-divider>
          <div class="detail_row">
            <div class="detail_name">物料编码</div>
            <div class="detail_value">
              {{ codeInfo.materialCode }}
            </div>
          </div>
          <u-divider :hairline="true"></u-divider>
          <div class="detail_row">
            <div class="detail_name">原料张数</div>
            <div class="detail_value">
              {{ codeInfo.materialQty }}
            </div>
          </div>
        </div>
        <div class="detail_content">
          <div class="detail_row">
            <div class="detail_name">物料批次</div>
            <div class="detail_value">
              {{ codeInfo.materialBatch }}
            </div>
          </div>
          <u-divider :hairline="true"></u-divider>
        </div>
        <div class="detail_content">
          <u-divider :hairline="true"></u-divider>
          <u-input
            :placeholder="`${codeInfo.storageSpaceCode}`"
            border="none"
            style="height: 44px; padding-left: 20px"
            v-model="storageLocation"
            :disabled="limit">
            <u-text text="储位编码" slot="prefix" margin="0 3px 0 0" type="tips"></u-text>
          </u-input>
        </div>
        <div class="operate">
          <div class="operate_confirm">
            <u-button
              text="上架"
              type="primary"
              shape="circle"
              @click="PlateCargoInfoOnTheShelf"
              :disabled="submitLoading"></u-button>
          </div>
        </div>
      </div>
    </div>
    <!--提示 -->
    <u-toast ref="uToast"></u-toast>
  </view>
</template>

<script>
import { request } from '@/net/request.js'
import ipConfig from '@/net/ipConfig'
import { showToast, showLoading, hideLoading } from '@/utils/index'
const API_URL = {
  PlateCargoInfoOnTheShelf: 'pdaData/ManuallyOperateBusiness/PlateCargoInfoOnTheShelf',
}
export default {
  data() {
    return {
      limit: true,
      account: ipConfig.getAccount(),
      ip: ipConfig.getIP(),
      codeInfo: {},
      storageLocation: '',
      submitLoading: false,
    }
  },
  onLoad() {
    const type = ipConfig.getType()
    this.limit = type != '1'
    uni.getStorage({
      key: 'ManualWarehouse4-1',
      success: res => {
        this.codeInfo = JSON.parse(res.data)
      },
      fail: function () {
        showToast('获取信息失败')
      },
    })
  },
  methods: {
    showToastLong(message, type = 'warning') {
      this.$refs.uToast.show({
        message,
        type: type,
      })
    },
    async PlateCargoInfoOnTheShelf() {
      if (!this.storageLocation) return showToast('请扫储位编码')
      if (this.submitLoading) return
      this.submitLoading = true
      showLoading('提交中...')
      try {
        let params = {
          account: this.account,
          id: this.codeInfo.id,
          storageLocation: this.storageLocation,
        }
        const res = await request({
          url: API_URL.PlateCargoInfoOnTheShelf,
          ip: this.ip,
          data: JSON.stringify(params),
        })

        const { code, message } = res.data
        if (code == 200) {
          this.showToastLong(message, 'success')
          setTimeout(() => {
            uni.navigateBack({
              delta: 1, // 返回的页面数，如果 delta 大于现有页面数，则返回到首页。
            })
          }, 1000)
        } else {
          this.showToastLong(message || '查询失败，请重试')
        }
      } catch (error) {
        this.showToastLong(error.errMsg || '网络异常，请检查网络连接')
      } finally {
        uni.hideLoading()
        setTimeout(() => {
          this.submitLoading = false
        }, 500)
      }
    },
  },
  onShow() {
    uni.$on('scancodedate', data => {
      let value = data.code.trim()
      if (!value) return showToast('扫码内容无效')
      this.storageLocation = value
    })
  },
  onHide() {
    uni.$off('scancodedate')
  },
  onUnload() {
    uni.$off('scancodedate')
    uni.removeStorageSync('ManualWarehouse4-1')
  },
}
</script>

<style scoped lang="scss">
.index {
  position: relative;
  height: 100%;
  box-sizing: border-box;
  overflow: hidden;

  .wrap {
    position: relative;
    height: 100%;
    box-sizing: border-box;
    background-color: #ddd;
    overflow: hidden;
    display: flex;
    flex-direction: column;

    .content {
      position: relative;
      flex: 1;
      box-sizing: border-box;
      overflow-y: scroll;
    }
  }
}
</style>
