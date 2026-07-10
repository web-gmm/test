<template>
  <view class="index" :class="{ 'no-scroll': showMaterial }">
    <div class="header">
      <div class="location">
        <u-input v-model="sourceSpaceCode" placeholder="请输入来源货位">
          <template slot="suffix">
            <u-button type="primary" @click="findBySpaceCodeStock" :disabled="!sourceSpaceCode">查询库存</u-button>
          </template>
        </u-input>
        <u-icon name="close-circle-fill" size="36" v-if="sourceSpaceCode" @click="clearSourceSpaceCode"></u-icon>
      </div>
      <div class="location">
        <u-input v-model="targetSpaceCode" style="height: 40px" placeholder="请输入目标货位"> </u-input>
        <u-icon name="close-circle-fill" size="36" v-if="targetSpaceCode" @click="targetSpaceCode = ''"></u-icon>
      </div>
      <div class="operateBtn" v-show="!showMaterial && !submitLoading">
        <u-button type="primary" :disabled="Object.keys(result).length == 0" @click="showMaterial = true"
          >选择库存</u-button
        >
        <u-button type="error" :disabled="Object.keys(result).length == 0" @click="allRemove" v-show="isAll == 'N'"
          >全部转移</u-button
        >
        <u-button type="error" :disabled="Object.keys(selected).length == 0" @click="cancelAll" v-show="isAll == 'Y'"
          >取消全选</u-button
        >
        <u-button type="warning" :disabled="Object.keys(selected).length == 0" @click="transferSubmit">提交</u-button>
      </div>
    </div>
    <u-empty v-if="Object.keys(selected).length == 0"> </u-empty>
    <u-collapse v-else>
      <u-collapse-item
        :title="`${materialCode} 总数量:${totalNum(group)}`"
        :name="materialCode"
        v-for="(group, materialCode) in selected"
        :label="group[Object.keys(group)[0]].materialName"
        :key="materialCode">
        <view class="list-card">
          <div class="card-content">
            <div class="card-item" v-for="info in group">
              <view style="font-size: 10px">{{ info.materialName }}</view>
              <view
                >编码:<span style="font-weight: 700; color: red">{{ info.materialCode }}</span></view
              >
              <view>批次:{{ info.materialBatch }}</view>
              <view>条码:{{ info.barcode }}</view>
              <view>
                数量:
                {{ info.editNum }}
              </view>
              <view>
                <span style="margin-right: 12rpx">来源{{ info.sourceSpaceCode }}</span>
                <span>目标{{ info.targetSpaceCode }}</span>
              </view>
              <div class="btn2">
                <u-icon
                  name="close-circle-fill"
                  color="red"
                  size="36"
                  @click="deleteTtem(materialCode, info)"
                  v-show="!selectLoading"></u-icon>
              </div>
            </div>
          </div>
        </view>
      </u-collapse-item>
    </u-collapse>
    <u-popup :show="showMaterial" mode="bottom" @close="close" bgColor="white">
      <div class="close" @click="close">
        <u-icon name="close-circle-fill" size="36"></u-icon>
      </div>
      <view class="wrap">
        <div class="search2">
          <u-search
            shape="square"
            placeholder="请输入物料编码"
            v-model="scanSearchInfo"
            @search="search"
            @custom="search"
            @clear="search"></u-search>
        </div>
        <view v-if="Object.keys(filterResult).length == 0">
          <u-empty> </u-empty>
        </view>
        <view v-for="(group, materialCode) in filterResult" class="list-card">
          <div class="card-content">
            <div class="card-item" v-for="info in group">
              <view style="font-size: 10px">{{ info.materialName }}</view>
              <view
                >编码:<span style="font-weight: 700; color: red">{{ info.materialCode }}</span></view
              >
              <view>批次:{{ info.materialBatch }}</view>
              <view>条码:{{ info.barcode }}</view>
              <view class="modifyNum">
                数量:
                <view class="number-input-wrap">
                  <u-input
                    v-model="info.editNum"
                    :key="info.barcode"
                    inputAlign="center"
                    confirmType="done"
                    clearable></u-input>
                </view>
                最大数量:{{ info.maxNumber }}
              </view>
              <div class="btn">
                <u-button type="primary" @click="addItem(materialCode, info)" v-show="!selectLoading">添加</u-button>
              </div>
            </div>
          </div>
          <div class="card-operate">
            <u-button type="error" icon="share-square" @click="addItemCode(materialCode)" v-show="!selectLoading"
              >全部添加</u-button
            >
          </div>
        </view>
      </view>
    </u-popup>
    <u-toast ref="uToast"></u-toast>
  </view>
</template>

<script>
import ipConfig from '@/net/ipConfig'
import { request } from '@/net/request'
const API_URL = {
  findBySpaceCodeStock: 'pdaData/findBySpaceCodeStock',
  transferSubmit: 'pdaData/transferSubmit',
}
import { showLoading, hideLoading } from '@/utils/index'
export default {
  data() {
    return {
      ip: ipConfig.getIP(),
      account: ipConfig.getAccount(),
      sourceSpaceCode: '',
      targetSpaceCode: '',
      showMaterial: false,
      list: [],
      result: {}, // 剩余库存（原始数据）
      filterResult: {}, //弹窗展示数据
      selected: {}, // 已选择数据
      scanSearchInfo: '',
      isAll: 'N',
      selectLoading: false,
      submitLoading: false,
    }
  },
  methods: {
    showToastLong(message, type = 'warning') {
      this.$refs.uToast.show({
        message,
        type: type,
      })
    },
    handleScanCode(value) {
      if (!this.showMaterial) {
        if (!this.sourceSpaceCode) {
          this.sourceSpaceCode = value
          this.findBySpaceCodeStock()
          return
        }
        if (!this.targetSpaceCode) {
          this.targetSpaceCode = value
          return
        }
        this.showToastLong('源货位与目标货位均已扫码，清空后重试')
      } else {
        this.scanSearchInfo = value
        this.search()
      }
    },
    clearSourceSpaceCode() {
      this.sourceSpaceCode = ''
      this.result = {}
      this.filterResult = {}
      this.selected = {}
    },
    async findBySpaceCodeStock() {
      if (!this.sourceSpaceCode) return this.showToastLong('请输入来源货位', 'error')
      this.result = {}
      this.filterResult = {}
      // 清空已选
      this.selected = {}
      showLoading('查询中...')
      try {
        let params = {
          storageSpaceCode: this.sourceSpaceCode,
        }
        const res = await request({
          url: API_URL.findBySpaceCodeStock,
          ip: this.ip,
          data: JSON.stringify(params),
        })
        let list = res.data.data || []
        this.list = list
        this.result = this.formatListToGroup(list)
        this.search()
      } catch (error) {
        this.showToastLong(error.errMsg || '获取库存失败', 'error')
      } finally {
        hideLoading()
      }
    },
    formatListToGroup(list) {
      const result = {}
      list.forEach(item => {
        const code = item.materialCode
        const bar = item.barcode
        if (!result[code]) {
          result[code] = {}
        }
        result[code][bar] = {
          ...item,
          maxNumber: Number(item.number),
          editNum: Number(item.number),
        }
      })
      return result
    },
    close() {
      this.showMaterial = false
      this.scanSearchInfo = ''
      this.search()
    },
    blur(info) {
      try {
        let num = Number(info.editNum)
        info.editNum = num
        if (isNaN(info.editNum) || info.editNum <= 0 || info.editNum > info.maxNumber) {
          info.editNum = info.maxNumber
          this.showToastLong('输入数量有误，已自动更正为最大数量，请重新添加', 'error')
          return false
        }
        return true
      } catch (error) {
      } finally {
      }
    },
    // 单个添加（相同barcode → 合并数量）
    addItem(materialCode, info) {
      if (!this.targetSpaceCode) {
        this.showMaterial = false
        return this.showToastLong('请先输入目标货位', 'error')
      }
      if (!this.blur(info)) return
      if (this.selectLoading) return
      this.selectLoading = true
      showLoading('添加中...')
      try {
        const addNum = Number(info.editNum)
        if (!this.selected[materialCode]) {
          this.$set(this.selected, materialCode, {})
        }
        const target = this.selected[materialCode]
        if (target[info.barcode]) {
          target[info.barcode].editNum += addNum
        } else {
          target[info.barcode] = {
            ...info,
            editNum: addNum,
            sourceSpaceCode: this.sourceSpaceCode,
            targetSpaceCode: this.targetSpaceCode,
          }
        }

        // ================== 核心：带响应式更新的扣减逻辑 ==================
        const updateStock = (data, code, bar, addNumber) => {
          if (!data[code] || !data[code][bar]) return

          const item = data[code][bar]
          const newEditNum = item.maxNumber - addNumber
          if (newEditNum <= 0) {
            // 删除：必须用 $delete 才能响应式刷新页面
            this.$delete(data[code], bar)
            // 组空了删除组
            if (Object.keys(data[code]).length === 0) {
              this.$delete(data, code)
            }
          } else {
            item.editNum = newEditNum
            item.maxNumber = newEditNum
          }
        }
        updateStock(this.result, materialCode, info.barcode, addNum)
        this.search()
        this.showToastLong('添加库存成功', 'success')
      } catch (error) {
        this.showToastLong('添加库存失败', 'error')
      } finally {
        setTimeout(() => {
          hideLoading()
          this.selectLoading = false
        }, 1000)
      }
    },
    deleteTtem(materialCode, info) {
      if (this.selectLoading) return
      this.selectLoading = true
      showLoading('删除中...')
      try {
        const delNum = Number(info.editNum)
        //更新selected
        let target = this.selected[materialCode]
        this.$delete(target, info.barcode)
        if (Object.keys(target).length === 0) {
          this.$delete(this.selected, materialCode)
        }
        //更新result
        if (!this.result[materialCode]) {
          this.result[materialCode] = {}
        }
        if (!this.result[materialCode][info.barcode]) {
          this.result[materialCode][info.barcode] = {
            ...info,
            editNum: delNum,
            maxNumber: delNum,
          }
        } else {
          this.result[materialCode][info.barcode].editNum += delNum
          this.result[materialCode][info.barcode].maxNumber += delNum
        }
        this.search()
      } catch (error) {
        this.showToastLong('删除库存失败', 'error')
      } finally {
        hideLoading()
        this.selectLoading = false
      }
    },
    addItemCode(materialCode) {
      if (!this.targetSpaceCode) {
        this.showMaterial = false
        return this.showToastLong('请先输入目标货位', 'error')
      }
      const updateStock = (data, code, bar, addNumber) => {
        if (!data[code] || !data[code][bar]) return

        const item = data[code][bar]
        const newEditNum = item.maxNumber - addNumber
        if (newEditNum <= 0) {
          // 删除：必须用 $delete 才能响应式刷新页面
          this.$delete(data[code], bar)
          // 组空了删除组
          if (Object.keys(data[code]).length === 0) {
            this.$delete(data, code)
          }
        } else {
          item.editNum = newEditNum
          item.maxNumber = newEditNum
        }
      }
      if (this.selectLoading) return
      this.selectLoading = true
      showLoading('添加中...')
      try {
        for (let barcode in this.result[materialCode]) {
          let info = this.result[materialCode][barcode]
          if (!this.blur(info)) return
          const addNum = Number(info.editNum)
          if (!this.selected[materialCode]) {
            this.$set(this.selected, materialCode, {})
          }
          const target = this.selected[materialCode]
          if (target[info.barcode]) {
            target[info.barcode].editNum += addNum
          } else {
            target[info.barcode] = {
              ...info,
              editNum: addNum,
              sourceSpaceCode: this.sourceSpaceCode,
              targetSpaceCode: this.targetSpaceCode,
            }
          }
          updateStock(this.result, materialCode, info.barcode, addNum)
          this.search()
        }
      } catch (error) {
        this.showToastLong('添加库存失败', 'error')
      } finally {
        setTimeout(() => {
          hideLoading()
          this.selectLoading = false
        }, 1000)
      }
    },
    allRemove() {
      if (!this.targetSpaceCode) {
        this.showMaterial = false
        return this.showToastLong('请先输入目标货位', 'error')
      }
      this.result = {}
      this.filterResult = {}
      this.selected = this.formatListToGroup(this.list)
      this.isAll = 'Y'
    },
    cancelAll() {
      this.selected = {}
      this.result = this.formatListToGroup(this.list)
      this.search()
      this.isAll = 'N'
    },
    // 计算已选分组总数量
    totalNum(group) {
      let total = 0
      for (let bar in group) {
        total += Number(group[bar].editNum)
      }
      return total
    },
    async transferSubmit() {
      if (this.submitLoading) return
      this.submitLoading = true
      showLoading('提交中...')
      try {
        let barcodeList = []
        for (let materialCode in this.selected) {
          for (let barcode in this.selected[materialCode]) {
            barcodeList.push({
              materialCode: materialCode,
              barcode: barcode,
              number: this.selected[materialCode][barcode].editNum,
            })
          }
        }
        if (Object.keys(this.result).length == 0) {
          this.isAll = 'Y'
        }
        let params = {
          sourceSpaceCode: this.sourceSpaceCode,
          targetSpaceCode: this.targetSpaceCode,
          isAll: this.isAll,
          barcodeList: barcodeList,
          account: this.account,
        }
        let res = await request({
          url: API_URL.transferSubmit,
          ip: this.ip,
          data: JSON.stringify(params),
        })
        let { code, data, message } = res.data
        if (code == 200) {
          this.showToastLong(message || '提交成功', 'success')
          this.sourceSpaceCode = ''
          this.targetSpaceCode = ''
          this.result = {}
          this.filterResult = {}
          this.selected = {}
        } else {
          this.showToastLong(message || '提交失败', 'error')
        }
      } catch (error) {
        this.showToastLong(error.errMsg || '提交失败', 'error')
      } finally {
        setTimeout(() => {
          hideLoading()
          this.submitLoading = false
        }, 500)
      }
    },
    search() {
      const keyword = this.scanSearchInfo.trim().toLowerCase()
      const filtered = {}
      // 从真实数据 result 里筛选，只赋值给展示对象 filterResult
      for (let code in this.result) {
        if (code.toLowerCase().includes(keyword)) {
          filtered[code] = this.result[code]
        }
      }
      this.filterResult = filtered // 只更新视图
    },
  },
  onLoad() {
    uni.$off('scancodedate')
    uni.$on('scancodedate', data => {
      let value = data.code.trim()
      if (!value) return this.showToastLong('扫码内容无效', 'error')
      this.handleScanCode(value)
    })
  },
  onUnload() {
    uni.$off('scancodedate')
  },
}
</script>

<style scoped lang="scss">
.index {
  position: relative;
  width: 100%;
  box-sizing: border-box;
  padding-top: 348rpx;
  overflow-y: scroll;
  .header {
    position: fixed;
    // position: absolute;
    top: 0;
    left: 0;
    right: 0;
    width: 100%;
    height: 348rpx;
    z-index: 9;
    box-sizing: border-box;
    background-color: white;
    .location {
      position: relative;
      margin-bottom: 12rpx;
      margin-left: 10rpx;
      margin-right: 10rpx;
      display: flex;
      flex-direction: row;
    }
    .operateBtn {
      position: relative;
      display: flex;
      flex-direction: row;
      column-gap: 12rpx;
    }
  }
}
.close {
  position: relative;
  display: flex;
  flex-direction: row;
  justify-content: right;
  padding-right: 20rpx;
  padding-top: 20rpx;
}
.wrap {
  position: relative;
  box-sizing: border-box;
  height: 80vh;
  background-color: white;
  overflow-y: scroll;
}
.search2 {
  position: sticky;
  z-index: 99;
  top: 0px;
  box-sizing: border-box;
  padding: 20rpx;
  background-color: white;
}
.list-card {
  position: relative;
  box-sizing: border-box;
  background-color: white;
  padding: 20rpx;
  // margin: 40rpx 20rpx 0 20rpx;
  border: 2px dotted #a9a9a9;
  color: #5d5d5d;
  font-size: 12px;
  .card-content {
    position: relative;
    box-sizing: border-box;
    .card-row {
      position: relative;
      display: flex;
      flex-direction: row;
      align-items: center;
    }
    .card-item {
      position: relative;
      padding-top: 20rpx;
      padding-bottom: 20rpx;
      border-bottom: 1px solid #a9a9a9;
      .modifyNum {
        position: relative;
        display: flex;
        flex-direction: row;
        align-items: center;
      }
      .btn {
        position: absolute;
        width: 72px;
        right: 20rpx;
        top: 50%;
        transform: translateY(-50%);
      }
      .btn2 {
        position: absolute;
        right: 20rpx;
        top: 50%;
        transform: translateY(-50%);
      }
    }
    .card-item:last-child {
      border-bottom: none;
    }
  }
  .card-operate {
    position: relative;
    display: flex;
    flex-direction: row;
  }
}
.number-input-wrap {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 50%;
  .u-input {
    padding-left: 0px !important;
    border-radius: 0 !important;
  }
  .u-button--info {
    border-radius: 0 !important;
    border: 0px !important;
    border-width: 0px !important;
    padding-left: 16px;
    padding-right: 16px;
    font-size: 24px;
  }
  .prefix {
    border-right: 1px solid #dadbde;
  }
  .suffix {
    border-left: 1px solid #dadbde;
  }
}
</style>
