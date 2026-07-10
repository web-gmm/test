<template>
  <div class="wrap">
    <view class="index" v-show="!loading">
      <div class="title">
        仓储管理系统
        <div class="logout" @click="showModal = true">
          <div class="icon"></div>
          退出
        </div>
      </div>
      <template>
        <div class="container" v-for="item in list" :key="item.name">
          <div class="tip" v-show="item.name !== '盘点业务'">
            <u-divider
              :text="item.name"
              textColor="rgba(16,16,16,0.8)"
              lineColor="rgba(16,16,16,0.8)"
              :dashed="true"></u-divider>
          </div>
          <u-grid :border="false" col="3" class="menu-grid">
            <u-grid-item
              v-for="listItem in item.value"
              :key="listItem.url"
              @click="go(listItem.url)"
              class="menu-grid-item">
              <u--image :src="listItem.src" width="32px" height="32px" @load="markImageReady" @error="markImageReady">
              </u--image>
              <text class="grid-text">{{ listItem.title }}</text>
            </u-grid-item>
          </u-grid>
        </div>
      </template>
      <scan-code></scan-code>
    </view>
    <u-modal
      :show="showModal"
      :content="content"
      cancelText="取消"
      showCancelButton
      confirmColor="#00492D"
      @confirm="logout"
      @cancel="showModal = false"></u-modal>
  </div>
</template>

<script>
import scanCode from '@/components/scan-code/scan-code.vue'
const MENU_LIST = [
  {
    name: '人工库业务',
    value: [
      {
        title: '原料采购上架',
        src: require('../../static/icon/1-1.png'),
        url: '/pages/ManualWarehouse/business_1/index',
      },
      {
        title: '生产退库上架',
        src: require('../../static/icon/1-4.png'),
        url: '/pages/ManualWarehouse/business_2/index',
      },
      {
        title: '原料手动上架',
        src: require('../../static/icon/1-3.png'),
        url: '/pages/ManualWarehouse/business_4/index',
      },
      {
        title: '线边库补料',
        src: require('../../static/icon/1-8.png'),
        url: '/pages/ManualWarehouse/business_7/index',
      },
      {
        title: '调拨',
        src: require('../../static/icon/1-9.png'),
        url: '/pages/ManualWarehouse/business_8/index',
      },
      {
        title: '退货下架',
        src: require('../../static/icon/1-6.png'),
        url: '/pages/ManualWarehouse/business_9/index',
      },
    ],
  },
  {
    name: '线边库业务',
    value: [
      {
        title: '原料采购入库',
        src: require('../../static/icon/2-1.png'),
        url: '/pages/LineSideWarehouse/business1/index',
      },
      {
        title: '原料手动入库',
        src: require('../../static/icon/2-3.png'),
        url: '/pages/LineSideWarehouse/business2/index',
      },
      {
        title: '垫板入库',
        src: require('../../static/icon/2-2.png'),
        url: '/pages/LineSideWarehouse/business3/index',
      },
      {
        title: '呆滞料出库',
        src: require('../../static/icon/2-5.png'),
        url: '/pages/LineSideWarehouse/business4/index',
      },
      {
        title: '原料手动出库',
        src: require('../../static/icon/2-6.png'),
        url: '/pages/LineSideWarehouse/business5/index',
      },
      {
        title: '垫板出库',
        src: require('../../static/icon/2-4.png'),
        url: '/pages/LineSideWarehouse/business6/index',
      },
    ],
  },
  {
    name: '人工配板',
    value: [
      {
        title: '人工拣选',
        src: require('../../static/icon/3-1.png'),
        url: '/pages/SelectionWarehouse/business1/index',
      },
      {
        title: '上架缓存库',
        src: require('../../static/icon/3-2.png'),
        url: '/pages/SelectionWarehouse/business2/index',
      },
      {
        title: '货位转移',
        src: require('../../static/icon/3-3.png'),
        url: '/pages/SelectionWarehouse/locationReLocation/index',
      },
    ],
  },
  {
    name: '缓存库业务',
    value: [
      {
        title: '待开料下架',
        src: require('../../static/icon/4-1.png'),
        url: '/pages/CacheRepository/business1/index',
      },
    ],
  },
  {
    name: '盘点业务',
    value: [
      {
        title: '盘点',
        src: require('../../static/icon/5-1.png'),
        url: '/pages/TakeStock/index',
      },
      {
        title: '库存查询',
        src: require('../../static/icon/5-2.png'),
        url: '/pages/stockInquiry/stockInquiry',
      },
      // {
      // 	title: "测试",
      // 	src: require("../../static/icon/test.png"),
      // 	url: "/pages/test/test"
      // }
    ],
  },
]

export default {
  data() {
    return {
      loadedCount: 0,
      totalImageCount: 0,
      loading: true,
      list: MENU_LIST,
      showModal: false,
      content: '确认退出系统吗？',
    }
  },
  methods: {
    showPageLoading() {
      uni.showLoading({
        title: '加载中',
        mask: true,
      })
    },
    hidePageLoading() {
      uni.hideLoading()
    },
    resetLoadingState() {
      this.loadedCount = 0
      this.loading = true
      this.totalImageCount = this.list.reduce((sum, group) => {
        return sum + (group.value ? group.value.length : 0)
      }, 0)
      if (this.totalImageCount === 0) {
        this.loading = false
        this.hidePageLoading()
      }
    },
    logout() {
      uni.clearStorageSync()
      uni.reLaunch({
        url: '/pages/login/login',
      })
    },
    go(url) {
      if (url) {
        uni.navigateTo({
          url: url,
        })
      }
    },
    markImageReady() {
      if (!this.loading) return
      this.loadedCount = this.loadedCount + 1
      if (this.loadedCount >= this.totalImageCount) {
        this.loading = false
        this.hidePageLoading()
      }
    },
    handleScanCodeData() {
      // noop: 保留扩展点，避免匿名函数无法解绑
    },
  },
  components: {
    scanCode,
  },
  onLoad() {
    this.showPageLoading()
    this.resetLoadingState()
  },
  onShow() {
    uni.$off('scancodedate')
    uni.$on('scancodedate', this.handleScanCodeData)
  },
  onUnload() {
    uni.$off('scancodedate')
    this.hidePageLoading()
  },
  onBackPress(options) {
    if (options.from == 'backbutton') {
      console.log('backbutton')
      this.showModal = true
      return true
    }
    if (options.from == 'navigateBack') {
      return false
    }
  },
}
</script>

<style lang="scss">
.wrap {
  position: relative;
  height: 100%;
  overflow: hidden;
}

.index {
  position: relative;
  width: 100%;
  height: 100%;
  color: #333333;
  background: linear-gradient(#f2f4f9 0%, #e6eaf4 100%);
  overflow-y: scroll;

  .title {
    position: relative;
    text-align: center;
    padding-top: 50px;
    padding-bottom: 14px;
    font-size: 20px;
    font-weight: bold;
    letter-spacing: 0em;
    box-sizing: border-box;
    display: flex;
    flex-direction: row;
    align-items: center;
    padding-left: 48px;
    padding-right: 48px;
    justify-content: space-between;

    .logout {
      position: relative;
      display: flex;
      flex-direction: row;
      justify-content: center;
      align-items: center;
      font-size: 16px;
      color: $uni-color-primary;

      .icon {
        width: 26px;
        height: 26px;
        background-image: url('@/static/icon/logout.png');
        background-size: 100% 100%;
        background-repeat: no-repeat;
      }
    }
  }

  .container {
    position: relative;
    font-size: 14px;

    .tip {
      position: relative;
      height: 50px;
      line-height: 50px;
      box-sizing: border-box;
      padding-left: 20px;
      padding-right: 20px;
      font-size: 16px;
      font-weight: 500;
      color: rgb(16, 16, 16);
    }

    .tip .line {
      position: absolute;
      left: 20px;
      right: 0px;
      height: 6px;
      bottom: 26px;
      opacity: 0.3;
    }
  }

  .menu-grid {
    padding-top: 18px;
    padding-bottom: 18px;
  }

  .menu-grid-item {
    margin-bottom: 6px;
    font-size: 14px;
    color: rgba(16, 16, 16, 0.8);
  }

  .grid-text {
    margin-top: 7px;
  }

  .container:last-child {
    margin-bottom: 24px;
  }
}
</style>
