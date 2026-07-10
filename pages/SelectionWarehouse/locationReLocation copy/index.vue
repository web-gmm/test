<template>
  <view class="index" :class="{ 'no-scroll': showMaterial }">
    <u--form labelPosition="left" labelWidth="90" :model="formInfo" :rules="rules" ref="uForm" class="form">
      <u-form-item label="来源货位" prop="sourceSpaceCode" borderBottom required>
        <u--input
          v-model="formInfo.sourceSpaceCode"
          border="none"
          style="background-color: #fffadd"
          clearable
          @focus="handleFocus('sourceSpaceCode')"
          @blur="handleBlur()">
        </u--input>
        <u-icon slot="right" name="scan" size="28"></u-icon>
      </u-form-item>
      <u-form-item label="目标货位" prop="targetSpaceCode" borderBottom required>
        <u--input
          v-model="formInfo.targetSpaceCode"
          border="none"
          style="background-color: #fffadd"
          clearable
          @focus="handleFocus('targetSpaceCode')"
          @blur="handleBlur()">
        </u--input>
        <u-icon slot="right" name="scan" size="28"></u-icon>
      </u-form-item>
      <u-form-item labelWidth="200" label="">
        <u-checkbox-group placement="column" @change="checkboxChange" v-model="checkboxValue1">
          <u-checkbox
            :customStyle="{ marginBottom: '8px', marginTop: '8px' }"
            shape="circle"
            label="全部转移"
            name="all"
            activeColor="#00492D"
            size="24"
            iconSize="16"
            :disabled="originalArr.length == 0">
          </u-checkbox>
        </u-checkbox-group>
      </u-form-item>
      <u-form-item label="物料" prop="materialCode" @click="handleShowMaterial" borderBottom required>
        <u--input
          v-model="formInfo.materialCode"
          disabled
          disabledColor="#ffffff"
          placeholder="请选择物料"
          border="none"></u--input>
        <u-icon slot="right" name="arrow-right" size="24"></u-icon>
      </u-form-item>
      <u-form-item label="  ">
        <view style="font-size: 24rpx">{{ materialName }}</view>
      </u-form-item>
      <u-form-item label="批次" borderBottom style="background: #f5f7fa" prop="materialBatch">
        <view>{{ formInfo.materialBatch }}</view>
      </u-form-item>
      <u-form-item label="数量" prop="number" required>
        <u--input
          v-model="formInfo.number"
          border="none"
          style="background-color: #fffadd"
          type="number"
          @blur="validateNumber">
        </u--input>
      </u-form-item>
    </u--form>
    <div class="submitList">
      <div class="submitItem" v-for="item in submitList" :key="item.barcode" style="font-size: 24rpx">
        <view>{{ item.materialCode }}/{{ item.materialName }}</view>
        <view class="batch"
          ><text>批次：{{ item.materialBatch }}</text> <text style="margin-left: 16px">{{ item.number }}</text></view
        >
        <view class="location">
          <text>来源：{{ formInfo.sourceSpaceCode }}</text
          ><text>目标：{{ formInfo.targetSpaceCode }}</text></view
        >
        <u-icon name="bookmark-fill" color="#00492D" size="28" class="editIcon"></u-icon>
        <u-icon name="close-circle-fill" color="red" size="28" class="removeIcon" @click="deleteItem(item)"> </u-icon>
      </div>
    </div>
    <div class="fixedBottom">
      <u-button type="success" @click="confirm">确认</u-button>
      <u-button type="primary" @click="submit" :disabled="submitList.length <= 0 || submitLoading" v-if="!submitLoading"
        >提交</u-button
      >
    </div>
    <u-action-sheet
      :show="showMaterial"
      :actions="filterData"
      @close="showMaterial = false"
      @select="materialSelect"
      class="actionSheet"
      :searchInfo="scanSearchInfo"
      @input="accept">
    </u-action-sheet>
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
      ip: '',
      account: '',
      formInfo: {
        sourceSpaceCode: '',
        targetSpaceCode: '',
        materialCode: '',
        number: '',
        materialBatch: '',
      },
      checkboxValue1: [],
      isAll: 'N',
      materialName: '',
      rules: {
        sourceSpaceCode: {
          type: 'string',
          required: true,
          message: '请填写来源货位',
          trigger: ['blur', 'change'],
        },
        targetSpaceCode: {
          type: 'string',
          required: true,
          message: '请填写目标货位',
          trigger: ['blur', 'change'],
        },
        materialCode: {
          type: 'string',
          required: true,
          message: '请选择物料',
        },
      },
      currentFocusName: '', //当前聚焦的输入框prop属性名
      isFocused: false, //是否有输入框处于聚焦状态
      showMaterial: false,
      originalArr: [],
      unSubmitList: [], //未添加到提交列表的数据
      filterData: [], //从unSubmitList筛选的数据
      submitList: [], //确认添加到提交列表的数据
      scanSearchInfo: '',
      selectedItem: null,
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
    handleFocus(value) {
      this.isFocused = true
      this.currentFocusName = value
    },
    handleBlur() {
      this.isFocused = false
    },
    handleShowMaterial() {
      this.scanSearchInfo = ''
      this.filterData = this.unSubmitList
      this.showMaterial = true
    },
    materialSelect(e) {
      let { materialCode, materialBatch, number, materialName } = e
      this.formInfo.materialCode = materialCode
      this.formInfo.materialBatch = materialBatch
      this.formInfo.number = number
      this.materialName = materialName
      this.selectedItem = e
      this.showMaterial = false
    },
    materialUnselect() {
      this.formInfo.materialCode = ''
      this.formInfo.materialBatch = ''
      this.formInfo.number = ''
      this.materialName = ''
      this.selectedItem = null
    },
    validateNumber() {
      if (!this.selectedItem) return
      let originalNumber = Number(this.selectedItem.number) || 0
      let num = Number(this.formInfo.number) || 0
      // 校验规则
      if (isNaN(num) || num <= 0 || num > originalNumber) {
        num = originalNumber
        this.formInfo.number = num
        this.showToastLong('输入数据有误,已自动修正', 'error')
      }
    },
    checkboxChange(checked) {
      this.isAll = checked.length > 0 ? 'Y' : 'N'
      this.checkboxValue1 = checked
    },
    search(key) {
      this.filterData = this.unSubmitList.filter(item => item.materialCode.includes(key))
    },
    deleteItem(item) {
      this.updateArray(this.submitList, this.unSubmitList, item)
    },
    accept(val) {
      this.scanSearchInfo = val
      this.search(this.scanSearchInfo)
    },
    confirm() {
      if (this.isAll == 'N') {
        this.$refs.uForm
          .validate()
          .then(res => {
            //先校验数据
            this.validateNumber()
            if (!this.selectedItem) return
            let { materialName, materialCode, materialBatch, barcode } = this.selectedItem
            let submitNum = Number(this.formInfo.number) || 0
            this.updateArray(this.unSubmitList, this.submitList, {
              materialName,
              materialCode,
              materialBatch,
              barcode,
              number: submitNum,
            })
          })
          .catch(err => {
            this.showToastLong(`${err[0]?.message} || '校验失败'`, 'error')
          })
      } else {
        if (!this.formInfo.targetSpaceCode) return this.showToastLong('请扫入目标货位', 'error')
        this.submitList = JSON.parse(JSON.stringify(this.originalArr))
        this.unSubmitList = []
        this.filterData = []
        this.materialUnselect()
        this.isTwoArraysEqual()
        this.showToastLong('已添加全部物料', 'success')
      }
    },
    submit() {
      let barcodeList = this.submitList.map(item => ({
        barcode: item.barcode,
        number: Number(item.number),
      }))
      let isAll = this.isAll == 'Y' && this.unSubmitList.length == 0 ? 'Y' : 'N'
      let submitData = {
        sourceSpaceCode: this.formInfo.sourceSpaceCode,
        targetSpaceCode: this.formInfo.targetSpaceCode,
        isAll: isAll,
        account: this.account,
        barcodeList: barcodeList,
      }
      this.transferSubmit(submitData)
    },
    transferSubmit(submitData) {
      if (this.submitLoading) return
      this.submitLoading = true
      showLoading('提交中...')
      request({
        url: API_URL.transferSubmit,
        ip: this.ip,
        data: submitData,
      })
        .then(res => {
          let { code, data, message } = res.data
          if (code == 200) {
            this.showToastLong(message || '提交成功', 'success')
            this.formInfo.sourceSpaceCode = ''
            this.formInfo.targetSpaceCode = ''
            this.reset()
          } else {
            this.showToastLong(message || '提交失败', 'error')
          }
        })
        .catch(error => {
          this.showToastLong(error.errMsg || '网络请求失败', 'error')
        })
        .finally(() => {
          uni.hideLoading()
          setTimeout(() => {
            this.submitLoading = false
          }, 500)
        })
    },
    reset() {
      // this.formInfo.targetSpaceCode = "";
      this.formInfo.materialCode = ''
      this.formInfo.number = ''
      this.formInfo.materialBatch = ''
      this.checkboxValue1 = []
      this.isAll = 'N'
      this.materialName = ''
      this.currentFocusName = ''
      this.isFocused = false
      this.showMaterial = false
      this.originalArr = []
      this.unSubmitList = []
      this.filterData = []
      this.submitList = []
      this.scanSearchInfo = ''
      this.selectedItem = null
    },
    async findBySpaceCodeStock() {
      showLoading('查询中...')
      try {
        let params = {
          storageSpaceCode: this.formInfo.sourceSpaceCode,
        }
        const res = await request({
          url: API_URL.findBySpaceCodeStock,
          ip: this.ip,
          data: JSON.stringify(params),
        })
        this.originalArr = res.data.data || []
        this.unSubmitList = JSON.parse(JSON.stringify(this.originalArr))
        this.filterData = [...this.unSubmitList]
      } catch (error) {
        this.showToastLong(error.errMsg || '获取库存失败', 'error')
      } finally {
        uni.hideLoading()
      }
    },
    //更新submitList和unSubmitList
    //fromArr输出数据 toArr接收数据
    updateArray(fromArr, toArr, item) {
      const { barcode, number } = item
      const num = Number(number) || 0
      if (num <= 0) return
      const sourceIdx = fromArr.findIndex(i => i.barcode === barcode)
      if (sourceIdx === -1) return
      // 目标数组累加
      const targetIdx = toArr.findIndex(i => i.barcode === barcode)
      if (targetIdx > -1) {
        toArr[targetIdx].number = Number(toArr[targetIdx].number) + num
      } else {
        toArr.unshift({
          ...item,
          number: num,
        })
      }
      // 源数组扣减
      fromArr[sourceIdx].number = Number(fromArr[sourceIdx].number) - num
      if (fromArr[sourceIdx].number <= 0) {
        fromArr.splice(sourceIdx, 1)
      }
      this.materialUnselect()
      this.isTwoArraysEqual()
      return
    },
    //判断submitList 和 originalArr 元素的barcode和number是否相等，相等的话全部转移选中，否则未选中
    //如果originalArr中元素全部添加到了submitList中   说明unSubmitList的长度等于0
    isTwoArraysEqual() {
      const allFinish = this.unSubmitList.length === 0
      this.isAll = allFinish ? 'Y' : 'N'
      this.checkboxValue1 = allFinish ? ['all'] : []
    },
  },
  onLoad() {
    this.ip = ipConfig.getIP()
    this.account = ipConfig.getAccount()
    uni.$off('scancodedate')
    uni.$on('scancodedate', data => {
      let value = data.code.trim()
      if (!value) return this.showToastLong('扫码内容无效', 'error')
      if (this.showMaterial) {
        this.scanSearchInfo = value
        this.search(value)
        return
      }
      //聚焦
      if (this.isFocused && this.currentFocusName) {
        this.formInfo[this.currentFocusName] = value
        return
      }
      //非聚焦
      if (this.formInfo.sourceSpaceCode == '') {
        this.formInfo.sourceSpaceCode = value
      } else if (this.formInfo.targetSpaceCode == '') {
        this.formInfo.targetSpaceCode = value
      } else {
        this.showToastLong('请先清空来源货位或者目标货位再扫码', 'error')
        return
      }
    })
  },
  onReady() {
    //如果需要兼容微信小程序，并且校验规则中含有方法等，只能通过setRules方法设置规则。
    this.$refs.uForm.setRules(this.rules)
  },
  onUnload() {
    uni.$off('scancodedate')
  },
  watch: {
    'formInfo.sourceSpaceCode': {
      immediate: false,
      handler(val) {
        let key = val.trim()
        if (!key) {
          this.reset()
          return this.showToastLong('请扫描来源货位', 'warning')
        }
        this.reset()
        this.findBySpaceCodeStock()
      },
    },
  },
}
</script>

<style scoped lang="scss">
.index {
  position: relative;
  height: 100%;
  width: 100%;
  box-sizing: border-box;
  padding-bottom: 56px;
  display: flex;
  flex-direction: column;
  overflow: hidden;

  .form {
    position: relative;
    box-sizing: border-box;
    background-color: white;
    padding: 0 24rpx 0 36rpx;
  }

  .submitList {
    position: relative;
    margin-top: 12rpx;
    flex: 1;
    overflow-y: scroll;
    box-sizing: border-box;

    .submitItem {
      position: relative;
      margin: 0rpx 12rpx 12rpx 12rpx;
      padding: 24rpx 36px;
      background-color: white;
      color: black;

      .batch {
        color: #999;
      }

      .location {
        position: relative;
        display: flex;
        flex-direction: row;
        justify-content: space-between;

        text {
          flex: 1;
        }

        color: #999;
      }

      .editIcon {
        position: absolute;
        top: 50%;
        transform: translateY(-50%);
        left: 6px;
      }

      .removeIcon {
        position: absolute;
        top: 50%;
        transform: translateY(-50%);
        right: 6px;
      }
    }
  }

  .fixedBottom {
    position: fixed;
    width: 100%;
    box-sizing: border-box;
    bottom: 6px;
    display: flex;
    flex-direction: row;
    padding: 0 6px;
    column-gap: 12px;
  }
}
</style>
