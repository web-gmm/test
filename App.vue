<script>
export default {}
</script>

<style lang="scss">
/*每个页面公共css */
/* 注意要写在第一行，同时给style标签加入lang="scss"属性 */
@import '@/uni_modules/uview-ui/index.scss';

//2025.11.13
page {
  width: 100%;
  box-sizing: border-box;
  background: #f2f4f8;
  background-color: #ddd;
  font-size: 14px;
  color: #333;
}

.search {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  height: 112rpx;
  box-sizing: border-box;
  z-index: 99;

  ::v-deep.u-button {
    padding-left: 56rpx !important;
    padding-right: 56rpx !important;
  }
}

//信息卡片
.card {
  position: relative;
  margin-bottom: 24rpx;
  width: 100%;
  box-sizing: border-box;
  background-color: white;
  color: #999;
  padding: 32rpx;

  .row {
    position: relative;
    display: flex;
    flex-direction: row;

    .state {
      position: absolute;
      right: 0;
      color: #f53f3f;
      font-size: 16px;
    }
  }
}

//无列表信息
.noOrder {
  display: flex;
  justify-content: center;
  align-items: center;
  height: 400rpx;
  font-size: 32rpx;
  color: #999;
}

.u-input {
  padding-top: 0px !important;
  padding-bottom: 0px !important;
  padding-right: 0px !important;
  background-color: white;
}

.uni-input-input {
  color: #666 !important;
}

.uni-input-placeholder {
  font-size: 14px !important;
}

// 详情页
.detail_title {
  box-sizing: border-box;
  padding-left: 20px;
  color: #333;
  font-weight: 600;
  height: 44px;
  line-height: 56px;
}

.detail_content {
  position: relative;
  background-color: white;

  .detail_row {
    position: relative;
    box-sizing: border-box;
    height: 44px;
    padding: 12px 20px;
    display: flex;
    flex-direction: row;
    justify-content: space-between;
    align-items: center;

    .detail_name {
      color: #666;
    }

    .detail_value {
      margin-left: 24px;
      flex: 1;
      color: #999;
    }
  }

  .u-divider {
    margin: 0 !important;
  }
}

//取消提交按钮
.operate {
  position: relative;
  margin-top: 24px;
  display: flex;
  flex-direction: row;
  justify-content: center;
  align-items: center;
  height: 72px;
  box-sizing: border-box;
  padding: 0 20px;

  .operate_reset {
    position: relative;
    flex: 1;
    margin-right: 24px;
  }

  .operate_confirm {
    flex: 1;
  }
}

// ========== 【滚动拦截关键样式：核心CSS】 ==========
.no-scroll {
  position: fixed;
  height: 100vh;
  overflow: hidden !important;
  top: 0;
  left: 0;
  right: 0;
}

.submitTip {
  position: relative;
  line-height: 32px;
  padding: 40px 20px;
  box-sizing: border-box;
  max-height: 80vh;
  overflow-y: scroll;

  .tip_row {
    position: relative;
    display: flex;
    flex-direction: row;
    color: #999;
  }
}

//statics
.statics {
  position: relative;
  height: 72px;
  border-radius: 8px;
  display: flex;
  flex-direction: row;
  background-color: white;

  .item {
    position: relative;
    flex: 1;
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: center;
    font-style: italic;
    color: #999;

    .count {
      font-size: 24px;
      font-weight: 700;
    }
  }

  .item1 {
    .count {
      color: #3c9cff;
    }
  }

  .item2 {
    .count {
      color: #f69402;
    }
  }

  .line {
    position: absolute;
    height: 70%;
    width: 1.5px;
    background-color: #999;
    opacity: 0.2;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
  }
}

.empty {
  text-align: center;
  padding: 100rpx 0;
  color: #999;
  font-size: 32rpx;
}
</style>
