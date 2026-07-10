<template>
  <view>
    <!-- 主内容区域：弹窗开启时添加禁止滚动类【滚动拦截核心DOM】 -->
    <div class="index" :class="{ 'no-scroll': popupVisible }">
      <div class="search">
        <u-subsection
          :list="tabList"
          :current="currentTab"
          @change="tabChange"
          activeColor="#00492D"
          style="height: 112rpx"></u-subsection>
      </div>
      <!-- 任务列表 -->
      <div v-for="item in taskList" :key="item.id" class="card">
        <div class="row">订单编号：{{ item.orderCode }}</div>
        <div class="row">
          条码信息：<span class="text-secondary">{{ item.barcode }}</span>
        </div>
        <div class="row">
          下架货位：<span class="text-secondary">{{ item.downShelvesLocation }}</span>
        </div>
        <div class="row">
          上架货位：<span class="text-secondary">{{ item.putShelvesLocation }}</span>
        </div>
        <div class="row">供料托盘：{{ item.rawBarcode }}</div>
        <div class="row">物料批次：{{ item.materialBatch }}</div>
        <div class="row">
          物料名称：<span style="font-size: 10px">{{ item.materialName }}</span>
        </div>
        <div class="row">物料编码：{{ item.materialCode }}</div>
        <div class="row">板材张数：{{ item.sheetQty }}</div>
        <div class="row">原有张数：{{ item.rawBarcodeQty }}</div>
        <div class="operate-btn-group" v-show="item.downShelvesStatus == '0'">
          <u-button
            type="warning"
            @click="openDownPopup(item)"
            v-if="!initLoading && !submitLoading"
            :disabled="initLoading || submitLoading">
            映射下架
          </u-button>
        </div>
        <div class="operate-btn-group" v-show="item.downShelvesStatus == '1' && item.putShelvesStatus == '0'">
          <u-button
            type="success"
            @click="openUpPopup(item)"
            v-if="!initLoading && !submitLoading"
            :disabled="initLoading || submitLoading">
            缓存上架
          </u-button>
        </div>
      </div>
      <div class="empty" v-if="taskList.length == 0">暂无数据</div>
    </div>
    <u-popup :show="downPopup.show" @close="closeAllPopup" mode="bottom" closeable>
      <view class="submitTip">
        <div class="tip_row">订单编号：{{ downPopup.taskInfo.orderCode }}</div>
        <div class="tip_row">条码信息：{{ downPopup.taskInfo.barcode }}</div>
        <div class="tip_row">
          下架货位：
          <u-input
            :placeholder="`${downPopup.taskInfo.downShelvesLocation}`"
            class="popup-input"
            v-model="downPopup.scanCode"
            :disabled="operateLimit"></u-input>
        </div>
        <div class="tip_row">上架货位：{{ downPopup.taskInfo.putShelvesLocation }}</div>
        <div class="tip_row">供料托盘：{{ downPopup.taskInfo.rawBarcode }}</div>
        <div class="tip_row">物料批次：{{ downPopup.taskInfo.materialBatch }}</div>
        <div class="tip_row">物料名称：{{ downPopup.taskInfo.materialName }}</div>
        <div class="tip_row">物料编码：{{ downPopup.taskInfo.materialCode }}</div>
        <div class="tip_row">板材张数：{{ downPopup.taskInfo.sheetQty }}</div>
        <div class="tip_row">原有张数：{{ downPopup.taskInfo.rawBarcodeQty }}</div>
        <div class="tip_row btn-row">
          <u-button
            shape="circle"
            @click="handleDownShelves"
            type="warning"
            :disabled="submitLoading"
            v-show="!submitLoading">
            映射下架
          </u-button>
        </div>
      </view>
    </u-popup>

    <!-- 缓存上架弹窗 -->
    <u-popup :show="upPopup.show" @close="closeAllPopup" mode="bottom" closeable>
      <view class="submitTip">
        <div class="tip_row">订单编号：{{ upPopup.taskInfo.orderCode }}</div>
        <div class="tip_row">条码信息：{{ upPopup.taskInfo.barcode }}</div>
        <div class="tip_row">下架货位：{{ upPopup.taskInfo.downShelvesLocation }}</div>
        <div class="tip_row">
          上架货位：
          <u-input
            :placeholder="`${upPopup.taskInfo.putShelvesLocation}`"
            class="popup-input"
            v-model="upPopup.scanCode"
            :disabled="operateLimit"></u-input>
        </div>
        <div class="tip_row">供料托盘：{{ upPopup.taskInfo.rawBarcode }}</div>
        <div class="tip_row">物料批次：{{ upPopup.taskInfo.materialBatch }}</div>
        <div class="tip_row">物料名称：{{ upPopup.taskInfo.materialName }}</div>
        <div class="tip_row">物料编码：{{ upPopup.taskInfo.materialCode }}</div>
        <div class="tip_row">板材张数：{{ upPopup.taskInfo.sheetQty }}</div>
        <div class="tip_row">原有张数：{{ upPopup.taskInfo.rawBarcodeQty }}</div>
        <div class="tip_row btn-row">
          <u-button
            type="primary"
            shape="circle"
            @click="handleUpShelves"
            :disabled="submitLoading"
            v-show="!submitLoading">
            上架缓存库
          </u-button>
        </div>
      </view>
    </u-popup>
    <u-toast ref="uToast"></u-toast>
  </view>
</template>

<script>
import { request } from '@/net/request'
import ipConfig from '@/net/ipConfig'
import { pageScrollToZero, showLoading, togglePullDownRefresh, hideLoading } from '@/utils/index.js'
// 接口路径常量
const API_URL = {
  GET_TASK_LIST: 'pda/mapping/findNotContinuedTask',
  DOWN_SHELVES: 'pda/mapping/palletsRemovedShelves',
  UP_SHELVES: 'pda/mapping/shelvesCacheWarehouse',
}

export default {
  data() {
    return {
      operateLimit: true,
      baseIp: '',
      userAccount: '',
      taskList: [],
      allTaskList: [],
      tabList: ['全部', '待处理', '执行中'],
      currentTab: 0,
      downPopup: {
        show: false,
        taskInfo: {},
        scanCode: '',
      },
      upPopup: {
        show: false,
        taskInfo: {},
        scanCode: '',
      },
      initLoading: false,
      submitLoading: false,
    }
  },
  computed: {
    popupVisible() {
      return this.downPopup.show || this.upPopup.show
    },
  },
  onLoad() {
    // 初始化基础信息
    this.baseIp = ipConfig.getIP()
    this.userAccount = ipConfig.getAccount()
    this.operateLimit = ipConfig.getType() != '1'
  },
  mounted() {
    // 扫码监听
    uni.$off('scancodedate')
    uni.$on('scancodedate', this.handleScanCode)
    // 获取任务列表
    this.getTaskList(false)
  },
  onUnload() {
    uni.$off('scancodedate')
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
    // 获取任务列表
    async getTaskList(isRefresh = false) {
      if (this.initLoading) return
      this.initLoading = true
      if (!isRefresh) showLoading()
      try {
        const res = await request({
          url: API_URL.GET_TASK_LIST,
          ip: this.baseIp,
        })
        const { code, data, message } = res.data || {}
        if (code == 200) {
          this.allTaskList = data
          this.tabChange(this.currentTab)
          if (isRefresh) this.showToastLong('刷新成功', 'success')
        } else {
          this.allTaskList = []
          this.taskList = []
          this.showToastLong(message || '请求失败', 'error')
        }
      } catch (error) {
        this.allTaskList = []
        this.taskList = []
        this.showToastLong(error.errMsg || '请求失败', 'error')
      } finally {
        hideLoading()
        if (isRefresh) uni.stopPullDownRefresh()
        setTimeout(() => {
          this.initLoading = false
        }, 500)
      }
    },
    // tab切换
    tabChange(index) {
      pageScrollToZero()
      this.currentTab = index
      if (index == 0) return (this.taskList = [...this.allTaskList])
      const targetState = String(index - 1)
      return (this.taskList = this.allTaskList.filter(item => item.downShelvesStatus == targetState))
    },
    // 打开下架弹窗
    openDownPopup(task) {
      if (this.initLoading || this.submitLoading) return
      this.downPopup.show = true
      this.downPopup.taskInfo = {
        ...task,
      }
      this.downPopup.scanCode = ''
      togglePullDownRefresh(false)
    },
    // 打开上架弹窗
    openUpPopup(task) {
      if (this.initLoading || this.submitLoading) return
      this.upPopup.show = true
      this.upPopup.taskInfo = {
        ...task,
      }
      this.upPopup.scanCode = ''
      togglePullDownRefresh(false)
    },
    // 关闭所有弹窗，重置状态
    closeAllPopup() {
      this.downPopup.show = false
      this.upPopup.show = false
      this.downPopup.scanCode = ''
      this.upPopup.scanCode = ''
      togglePullDownRefresh(true)
    },
    // 扫码赋值逻辑
    handleScanCode(data) {
      const code = data.code.trim() || ''
      if (!code) return this.showToastLong('扫码内容无效', 'error')
      // 根据弹窗类型赋值对应扫码字段
      if (this.upPopup.show) {
        this.upPopup.scanCode = code
      } else if (this.downPopup.show) {
        this.downPopup.scanCode = code
      }
    },
    // 执行下架操作
    async handleDownShelves() {
      const { scanCode, taskInfo } = this.downPopup
      // 前置校验
      if (!scanCode) {
        this.showToastLong('扫码内容无效', 'error')
        return
      }
      if (scanCode !== taskInfo.downShelvesLocation) {
        this.showToastLong(`储位编码不匹配，请重新扫描${taskInfo.downShelvesLocation}`, 'error')
        return
      }
      if (this.submitLoading) return
      this.submitLoading = true
      showLoading('下架中...')
      const params = {
        barcode: taskInfo.barcode,
        rawBarcode: taskInfo.rawBarcode,
        account: this.userAccount,
      }
      try {
        const res = await request({
          url: API_URL.DOWN_SHELVES,
          ip: this.baseIp,
          data: JSON.stringify(params),
        })

        const { code, message } = res.data || {}
        if (code != 200) {
          this.showToastLong(message || '下架失败', 'error')
          return
        }
        await this.getTaskList(false)
        this.closeAllPopup()
        this.showToastLong(message || '下架成功', 'success')
      } catch (error) {
        this.showToastLong(error.errMsg || '下架失败，请重试', 'error')
      } finally {
        hideLoading()
        setTimeout(() => {
          this.submitLoading = false
        }, 1000)
      }
    },
    // 执行上架操作
    async handleUpShelves() {
      const { scanCode, taskInfo } = this.upPopup
      if (!scanCode) {
        this.showToastLong('请扫描储位编码', 'error')
        return
      }
      if (this.submitLoading) return
      this.submitLoading = true
      showLoading('上架中...')
      const params = {
        storageSpaceCode: scanCode,
        barcode: taskInfo.barcode,
        account: this.userAccount,
      }

      try {
        const res = await request({
          url: API_URL.UP_SHELVES,
          ip: this.baseIp,
          data: JSON.stringify(params),
        })

        const { code, message } = res.data || {}
        if (code != 200) {
          this.showToastLong(message || '上架失败', 'error')
          return
        }
        await this.getTaskList(false)
        this.closeAllPopup()
        this.showToastLong(message || '上架成功', 'success')
      } catch (error) {
        this.showToastLong(error.errMsg || '上架失败，请重试', 'error')
      } finally {
        hideLoading()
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
  background-color: #ddd;
  box-sizing: border-box;
  padding-top: 112rpx;
  width: 100%;

  .search {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
  }

  .text-secondary {
    color: #666;
  }

  .operate-btn-group {
    position: absolute;
    right: 24rpx;
    top: 24px;
    // transform: translateY(-50%);
    display: flex;
    flex-direction: column;
    gap: 12rpx;
  }
}
</style>
