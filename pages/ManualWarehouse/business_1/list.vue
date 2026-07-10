<template>
  <div>
    <view class="index">
      <div class="search">
        <span style="color: #999">入库单号</span>:
        {{ order }}
        <div class="state">
          <span style="margin-right: 20rpx">{{ orderCompleted }}/{{ orderTotal }}</span> {{ unfinished }} /
          {{ totalNumber }}
        </div>
      </div>
      <u-checkbox-group placement="column" @change="checkboxChange" v-model="checkedList" activeColor="red">
        <div class="card" v-for="(item, index) in orders" :key="item.id">
          <div class="card_content">
            <!-- 状态：0等待上架 1部分上架 -->
            <div class="stateFlag">
              <u-tag text="等待上架" type="success" plain v-if="item.state == 0"></u-tag>
              <u-tag text="部分上架" type="warning" plain v-else></u-tag>
            </div>
            <u-checkbox
              :customStyle="{ marginBottom: '8px' }"
              :label="item.materialCode"
              :name="item.id"
              shape="circle"
              activeColor="#00492D"
              labelSize="10">
            </u-checkbox>
            <div class="row">
              <div class="column">
                物料：
                <span style="font-size: 30rpx; color: black; font-weight: 700">
                  {{ item.materialName }}
                </span>
              </div>
            </div>
            <div class="row">
              <div>工厂：{{ item.factory | factoryName }}</div>
              <div style="margin-left: 16rpx">尺寸：{{ item.size }}</div>
            </div>
            <div class="row">
              <div class="column">
                货位：
                <u-input v-model.trim="item.storageLocation" :readonly="limit"> </u-input>
                <u-icon
                  v-if="item.storageLocation"
                  name="close-circle-fill"
                  color="#999"
                  size="30"
                  @click="clearLocation(item)"
                  style="margin-left: 8rpx"></u-icon>
              </div>
            </div>
            <div class="row">
              <div class="column">推荐货位：{{ item.recommendedStorageLocation }}</div>
            </div>
            <div class="row">
              <div>批次：{{ item.materialBatch }}</div>
            </div>
            <div class="row">
              <div class="column">
                数量：<u-input
                  v-model="item.quality"
                  clearable
                  @blur="blur(item)"
                  @clear="clear(item)"
                  :focus="item.id == id">
                </u-input>
              </div>
              <div class="column">{{ item.actQuality }}/{{ item.purchaseQuality }}</div>
            </div>
            <div class="row">单位:张</div>
          </div>
        </div>
      </u-checkbox-group>
      <div class="empty" v-if="orders.length == 0">暂无数据</div>
      <div class="operate">
        <u-checkbox-group @change="checkboxChangeAll">
          <u-checkbox label="全选" name="checkAll" :checked="isAllChecked" shape="circle" activeColor="#00492D">
          </u-checkbox>
        </u-checkbox-group>
        <u-button
          type="primary"
          text="上架"
          style="margin-left: 16px"
          @click="checkOrders"
          :disabled="checkedList.length == 0 || submitLoading">
        </u-button>
      </div>
    </view>
    <!--数量提示 -->
    <u-toast ref="uToast"></u-toast>
    <!-- 提交提示 -->
    <u-modal
      :show="showModel"
      @confirm="confirmSubmit"
      ref="uModal"
      :content="content"
      @cancel="cancel"
      confirmText="确认上架"
      :showConfirmButton="!submitLoading"
      showCancelButton>
    </u-modal>
  </div>
</template>

<script>
const API_URL = {
  purchaseAndShelving: 'pdaData/PurchaseOnShelvesView/purchaseAndShelving',
  purchaseAndStorage: 'pdaData/PurchaseOnShelvesView/purchaseAndStorage',
  findTypeDocumentInfo: 'pdaData/findTypeDocumentInfo',
}
import { request } from '@/net/request'
import ipConfig from '@/net/ipConfig'
import { showLoading, hideLoading, pageScrollToZero } from '@/utils/index'
export default {
  data() {
    return {
      ip: ipConfig.getIP(),
      account: ipConfig.getAccount(),
      limit: ipConfig.getType() != '1',
      order: '',
      unfinished: '',
      totalNumber: '',
      orders: [],
      checkedList: [],
      showModel: false,
      content: '',
      submitLoading: false,
      orderTotal: '',
      orderCompleted: '',
      id: -1,
    }
  },
  mounted() {
    this.getData(false)
    this.updateTotal()
  },
  onPullDownRefresh() {
    this.refresh(true)
  },
  onLoad(options) {
    this.order = options.order
    this.unfinished = options.number
    this.totalNumber = options.totalNumber
  },
  onShow() {
    uni.$on('scancodedate', data => {
      let code = data.code.trim()
      if (!code) return this.showToastLong('扫码内容无效', 'error')
      this.handleScanCode(code)
    })
  },
  onUnload() {
    uni.$off('scancodedate')
  },
  onHide() {
    uni.$off('scancodedate')
  },
  methods: {
    showToastLong(message, type = 'warning') {
      this.$refs.uToast.show({
        message,
        type: type,
      })
    },
    async refresh(isRefresh = false) {
      this.checkedList = []
      this.content = ''
      this.showModel = false
      pageScrollToZero()
      await this.getData(isRefresh)
      await this.updateTotal()
    },
    async getData(isRefresh = false) {
      if (!isRefresh) showLoading()
      try {
        const res = await request({
          url: API_URL.purchaseAndShelving,
          ip: this.ip,
          data: {
            order: this.order,
          },
        })
        const { code, data, message } = res.data
        if (code == 200) {
          if (isRefresh) this.showToastLong(message || '刷新成功', 'success')
          if (data.length > 0) {
            this.orders = data.map(item => ({
              ...item,
              storageLocation: '',
              quality: Number(item.purchaseQuality) - Number(item.actQuality),
              remain: Number(item.purchaseQuality) - Number(item.actQuality),
            }))
            this.orderTotal = data[0].orderTotal
            this.orderCompleted = data[0].orderCompleted
          } else {
            this.showToastLong('全部完成', 'success')
            setTimeout(() => {
              uni.navigateBack()
            }, 1000)
          }
        } else {
          this.orders = []
          this.orderTotal = ''
          this.orderCompleted = ''
          this.unfinished = ''
          this.totalNumber = ''
          this.showToastLong(message || '请求失败', 'error')
        }
      } catch (err) {
        this.orders = []
        this.orderTotal = ''
        this.orderCompleted = ''
        this.unfinished = ''
        this.totalNumber = ''
        this.showToastLong(err.errMsg || '请求失败', 'error')
      } finally {
        hideLoading()
        if (isRefresh) uni.stopPullDownRefresh()
      }
    },
    async updateTotal() {
      let params = {
        type: 'B',
        order: this.order,
      }
      try {
        const res = await request({
          url: API_URL.findTypeDocumentInfo,
          ip: this.ip,
          data: JSON.stringify(params),
        })
        const { code, data, message } = res.data
        if (code == 200) {
          if (data.length > 0) {
            this.unfinished = data[0].number
            this.totalNumber = data[0].totalNumber
          } else {
            this.unfinished = this.totalNumber
          }
        } else {
        }
      } catch (error) {
      } finally {
      }
    },
    async purchaseAndStorage(orders) {
      if (this.submitLoading) return
      this.submitLoading = true
      showLoading('上架中...')
      let submitOrders = orders.map(item => ({
        ...item,
        latestSubmit: item.quality,
      }))
      try {
        let params = {
          account: this.account,
          purchaseNumber: this.order,
          purchaseShelvesList: submitOrders,
        }
        const res = await request({
          url: API_URL.purchaseAndStorage,
          ip: this.ip,
          data: JSON.stringify(params),
        })
        const { code, data, message } = res.data
        if (code == 200) {
          await this.refresh(false)
          this.showToastLong(message || '上架成功', 'success')
        } else {
          this.showToastLong(message || '请求失败', 'error')
          setTimeout(() => {
            this.showModel = false
          }, 500)
        }
      } catch (err) {
        this.showToastLong(err.errMsg || '请求失败', 'error')
        setTimeout(() => {
          this.showModel = false
        }, 500)
      } finally {
        hideLoading()
        setTimeout(() => {
          this.submitLoading = false
        }, 1000)
      }
    },
    checkboxChange(n) {
      this.checkedList = n
    },
    checkboxChangeAll(n) {
      if (n.length == 0) {
        this.checkedList = []
      } else {
        this.checkedList = this.orders.map(item => item.id)
      }
    },
    checkAndFixRemain(item) {
      const { remain, quality } = item
      if (quality <= 0 || quality > remain) {
        this.$refs.uToast.show({
          message: '数量填写异常，已自动更正为最大可提交数量',
          type: 'error',
        })
        item.quality = remain
        return false
      } else {
        return true
      }
    },
    blur(item) {
      this.checkAndFixRemain(item)
    },
    clear(item) {
      item.quality = ''
      this.id = -1
      this.$nextTick(() => {
        this.id = item.id
      })
    },
    clearLocation(item) {
      item.storageLocation = ''
    },
    checkOrders() {
      let orders = this.orders,
        checkedList = this.checkedList
      const selectedOrders = orders.filter(order => checkedList.includes(order.id))
      const notAllSelectedIds = [] // 不满足：未全部选中
      const qualityNotEqualIds = [] // 不满足：actQuality != remain
      const isAllSelected = selectedOrders.length === orders.length
      // 检查selectedOrders列表中的storageLocation是否为空字符串
      let hasEmptyStorageLocation = selectedOrders.some(order => !order.storageLocation.trim())
      if (hasEmptyStorageLocation) {
        this.showToastLong('请先填写选中物料的货位信息', 'error')
        return
      }

      if (!isAllSelected) {
        // 把【没被选中的订单ID】放进去
        orders.forEach(order => {
          if (!checkedList.includes(order.id)) {
            notAllSelectedIds.push(order.id)
          }
        })
      }
      // ==============================================
      // 条件2：选中的订单 quality === remain
      // ==============================================
      selectedOrders.forEach(order => {
        if (Number(order.quality) !== Number(order.remain)) {
          qualityNotEqualIds.push(order.id)
        }
      })

      let allPass = notAllSelectedIds.length === 0 && qualityNotEqualIds.length === 0
      if (allPass) return this.purchaseAndStorage(this.orders)
      this.content = ''
      if (notAllSelectedIds.length != 0) {
        this.content = `有未选中订单`
      }
      if (qualityNotEqualIds.length != 0) {
        this.content += `\n有订单实际数量与最大可提交数量不一致！`
      }
      this.showModel = true
    },
    confirmSubmit() {
      const selectedOrders = this.orders.filter(order => this.checkedList.includes(order.id))
      this.purchaseAndStorage(selectedOrders)
    },
    cancel() {
      this.showModel = false
    },
    handleScanCode(code) {
      // 1. 先从【已选中的条目】里找 第一条 货位为空的
      let checkedItems = this.orders.filter(item => this.checkedList.includes(item.id))
      let target = checkedItems.find(item => !item.storageLocation?.trim())

      // 2. 如果选中里没有 → 从【全部订单】找 第一条 货位为空的
      if (!target) {
        target = this.orders.find(item => !item.storageLocation?.trim())
      }

      // 3. 如果找到了
      if (target) {
        // 赋值货位
        target.storageLocation = code

        // 把这条 id 加入选中列表（自动选中）
        if (!this.checkedList.includes(target.id)) {
          this.checkedList.push(target.id)
        }
      }
      // 4. 所有货位都填满了 → 提示完成
      else {
        this.showToastLong('已全部扫描完成', 'success')
      }
    },
  },
  computed: {
    isAllChecked() {
      return this.orders.length !== 0 && this.orders.length === this.checkedList.length
    },
  },
}
</script>
<style scoped lang="scss">
.index {
  position: relative;
  background-color: #ddd;
  box-sizing: border-box;
  width: 100%;
  padding-top: 112rpx;
  padding-bottom: 112px;

  .search {
    position: fixed;
    box-sizing: border-box;
    line-height: 112rpx;
    z-index: 99;
    background-color: white;
    color: #00492d;
    padding-left: 32rpx;
    font-size: 32rpx;
    .state {
      position: absolute;
      color: red;
      right: 24rpx;
      top: 50%;
      transform: translateY(-50%);
    }
  }

  .card {
    margin-top: 24rpx;

    .state {
      position: absolute;
      color: red;
      right: 24rpx;
      top: 50%;
      transform: translateY(-50%);
    }

    .stateFlag {
      position: absolute;
      right: 0;
      top: 24rpx;
      right: 6rpx;
    }
  }

  .row {
    position: relative;
    display: flex;
    flex-direction: row;

    .column {
      position: relative;
      flex: 1;
      display: flex;
      flex-direction: row;
      margin-right: 6rpx;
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
  }
}
</style>
