<template>
  <view class="index">
    <div class="detail_content">
      <div class="detail_row" @click="show = true">
        <div class="detail_name">站点信息</div>
        <div class="detail_value">
          {{ site }}
          <u-icon
            name="arrow-right"
            size="26"
            style="position: absolute; top: 50%; transform: translateY(-50%); right: 12px"></u-icon>
        </div>
      </div>
    </div>
    <div class="detail_content">
      <div class="detail_row">
        <div class="detail_name">条码信息</div>
        <div class="detail_value">{{ codeInfo.barcode }}</div>
      </div>
    </div>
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
        <div class="detail_name">物料张数</div>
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
      <div class="detail_row">
        <div class="detail_name">所在工厂</div>
        <div class="detail_value">
          {{ codeInfo.factory | factoryName }}
        </div>
      </div>
    </div>
    <div class="operate">
      <div class="operate_confirm">
        <u-button
          text="入库"
          type="primary"
          shape="circle"
          @click="PlateCargoInfoOnArea"
          :disabled="submitLoading"></u-button>
      </div>
    </div>
    <!-- 站点信息 -->
    <u-picker :show="show" :columns="columnSite" @cancel="close" @confirm="confirmSite" keyName="siteCode"> </u-picker>
    <u-toast ref="uToast"></u-toast>
  </view>
</template>

<script>
import { request } from '@/net/request.js'
import ipConfig from '@/net/ipConfig'
import { showToast, showLoading, hideLoading } from '@/utils/index'
const API_URL = {
  findInboundSite: 'pda/findInboundSite',
  PlateCargoInfoOnArea: 'pdaData/ManuallyOperateAreaBusiness/PlateCargoInfoOnArea',
}
export default {
  data() {
    return {
      account: ipConfig.getAccount(),
      ip: ipConfig.getIP(),
      codeInfo: {},
      site: '4001',
      columnSite: [],
      show: false,
      submitLoading: false,
    }
  },
  onLoad() {
    try {
      uni.getStorage({
        key: 'LineSideWarehouse2-1',
        success: res => {
          this.codeInfo = JSON.parse(res.data)
        },
        fail: () => {
          showToast('获取缓存信息失败', 'error')
        },
      })
    } catch (err) {
      console.log(err)
      showToast('请返回重新操作', 'error')
    } finally {
    }
    this.getSiteList()
  },
  onUnload() {
    uni.removeStorageSync('LineSideWarehouse2-1')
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
          this.columnSite = [data]
        } else {
          this.showToastLong(message || '请求失败', 'error')
          this.columnSite = []
        }
      } catch (err) {
        this.showToastLong(err.errMsg || '请求失败', 'error')
        this.columnSite = []
      }
    },
    async PlateCargoInfoOnArea() {
      if (this.submitLoading) return
      this.submitLoading = true
      showLoading('入库中...')
      try {
        let params = {
          id: this.codeInfo.id,
          account: this.account,
          site: this.site,
        }
        const res = await request({
          url: API_URL.PlateCargoInfoOnArea,
          ip: this.ip,
          data: JSON.stringify(params),
        })
        let { code, message } = res.data
        if (code == 200) {
          this.showToastLong(message || '入库成功', 'success')
          setTimeout(() => {
            uni.navigateBack({
              delta: 1, // 返回的页面数，如果 delta 大于现有页面数，则返回到首页。
            })
          }, 1000)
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
    close() {
      this.show = false
    },
    confirmSite(val) {
      this.site = val.value[0].siteCode
      this.show = false
    },
  },
}
</script>

<style scoped lang="scss">
.index {
  position: relative;
}
</style>
