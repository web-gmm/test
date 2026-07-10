<template>
  <view class="index">
    <!-- 顶部搜索栏 -->
    <view class="top_search">
      <view class="flex-row">
        <u-input disabled v-model="valueName" placeholder="请选择">
          <template slot="suffix">
            <u-button text="选择类型" type="primary" @click="showType = true" />
          </template>
        </u-input>
      </view>

      <u-input
        v-model="inputInfo"
        placeholder="请输入或扫描"
        prefixIcon="search"
        :prefixIconStyle="{ fontSize: '24px' }"
        border="surround"
        clearable
        @confirm="search">
        <template slot="suffix">
          <u-button text="开始查询" @click="search" />
        </template>
      </u-input>
    </view>

    <!-- 储位信息 -->
    <view class="storageInfo" v-if="hasStorageInfo">
      <view>工厂：{{ storageInfo.factory | factoryName }}</view>
      <view>仓库：{{ storageInfo.areaName }}</view>
      <view>储位：{{ storageInfo.storageSpaceCode }}</view>
    </view>

    <!-- 库存列表 -->
    <view class="card" v-for="item in orders" :key="item.order">
      <view class="row">
        <view>产品名称：{{ item.materialName }}</view>
      </view>
      <view class="row">
        <view>产品编码：{{ item.materialCode }}</view>
      </view>
      <div class="row">货位编码：{{ item.storageSpaceCode }}</div>
      <view class="row">
        <view>工厂：{{ item.factory | factoryName }}</view>
        <view>
          状态：<span :class="item.state === 'Y' ? 'text-green' : 'text-red'">
            {{ item.state === 'Y' ? '冻结不可用' : '正常' }}
          </span>
        </view>
      </view>
      <view class="row">
        <view>规格：{{ item.size }}</view>
        <view>批次：{{ item.materialBatch }}</view>
      </view>
      <view class="row">
        <view>单位：{{ item.unit }}</view>
        <view>数量：{{ item.number }}</view>
      </view>
    </view>

    <!-- 弹窗 & 提示 -->
    <u-toast ref="uToast" />
    <u-picker
      :show="showType"
      :columns="typeList"
      @cancel="closePicker"
      keyName="label"
      @confirm="handleTypeConfirm"
      @change="clearInfo" />
  </view>
</template>

<script>
import { request } from '@/net/request'
import ipConfig from '@/net/ipConfig'
// 接口路径常量
const API_URL = {
  Find_Stock_Return: 'pdaData/findStockReturn',
  Find_Storage_SpaceInfo: 'pdaData/findStorageSpaceInfo',
}
import { showLoading, hideLoading } from '@/utils/index'
export default {
  name: 'StockQuery',
  data() {
    return {
      baseIp: ipConfig.getIP(),
      factory: '1580',
      value: '',
      valueName: '',
      showType: false,
      inputInfo: '',
      storageInfo: {},
      orders: [],
      typeList: [
        [
          {
            label: '物料名称',
            value: 'materialName',
          },
          {
            label: '物料编码',
            value: 'materialCode',
          },
          {
            label: '储位',
            value: 'storageSpaceCode',
          },
        ],
      ],
    }
  },
  mounted() {
    uni.$off('scancodedate')
    uni.$on('scancodedate', this.handleScanCode)
  },
  onUnload() {
    uni.$off('scancodedate')
  },
  computed: {
    hasStorageInfo() {
      return Object.keys(this.storageInfo).length > 0
    },
  },
  methods: {
    showToastLong(message, type = 'warning') {
      this.$refs.uToast.show({
        message,
        type: type,
      })
    },
    // 扫码监听
    handleScanCode(data) {
      const code = data.code.trim() || ''
      if (!code) return this.showToastLong('扫码内容无效', 'error')
      if (this.inputInfo == code) return this.showToastLong('请勿重复扫码', 'error')
      this.inputInfo = code
      this.search()
    },

    // 查询主方法
    search() {
      this.clearInfo()
      if (!this.value) {
        return this.showToastLong('请先选择类型', 'error')
      }
      const params = {
        factory: this.factory,
        materialName: '',
        materialCode: '',
        storageSpaceCode: '',
      }
      params[this.value] = this.inputInfo

      this.findStockReturn(params)

      if (this.value === 'storageSpaceCode') {
        this.findStorageSpaceInfo()
      }
    },

    // 查询库存
    async findStockReturn(params) {
      showLoading('查询中...')
      try {
        const res = await request({
          url: API_URL.Find_Stock_Return,
          ip: this.baseIp,
          data: JSON.stringify(params),
        })

        const { code, data, message } = res.data
        if (code == 200) {
          this.orders = data
          if (!data.length) this.showToastLong('没有查询到库存', 'error')
        } else {
          this.showToastLong(message || '查询失败', 'error')
        }
      } catch (err) {
        this.showToastLong(err.errMsg || '查询失败', 'error')
      } finally {
        uni.hideLoading()
        uni.pageScrollTo({
          scrollTop: 0,
          duration: 0,
        })
      }
    },

    // 查询储位
    async findStorageSpaceInfo() {
      try {
        const res = await request({
          url: API_URL.Find_Storage_SpaceInfo,
          ip: this.baseIp,
          data: JSON.stringify({
            storageSpaceCode: this.inputInfo,
          }),
        })

        const { code, data, message } = res.data
        this.storageInfo = code == 200 ? data : {}
        if (code !== 200) this.showToastLong(message, 'error')
      } catch (err) {
        this.storageInfo = {}
        this.showToastLong(err.errMsg || '储位查询失败', 'error')
      } finally {
        uni.hideLoading()
      }
    },

    handleTypeConfirm(val) {
      const item = val.value[0]
      this.valueName = item.label
      this.value = item.value
      this.showType = false
    },

    closePicker() {
      this.showType = false
    },

    clearInfo() {
      this.storageInfo = {}
      this.orders = []
    },
  },
}
</script>

<style scoped lang="scss">
.index {
  position: relative;
  width: 100%;
  background-color: #ddd;
  padding-top: 236rpx;

  .top_search {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    height: 224rpx;
    z-index: 99;
  }

  .flex-row {
    position: relative;
    display: flex;
    flex-direction: row;
  }

  .row {
    display: flex;
    flex-direction: row;

    div {
      flex: 1;
    }
  }

  .storageInfo {
    margin: 32rpx 0;
    padding: 32rpx;
    background-color: white;
    box-sizing: border-box;
  }

  .text-green {
    color: green;
  }

  .text-red {
    color: red;
  }
}
</style>
