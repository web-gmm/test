class IPConfig{
    constructor(){
        this.IP="";
        this.account="";
    }
    getIP(){
        return uni.getStorageSync('settingIP');
    }
    setIP(value){
        uni.setStorageSync('settingIP', value)
    }
    getAccount(){
        return uni.getStorageSync("account");
    }
    setAccount(value){
        uni.setStorageSync("account",value)
    }
    getType(){
        return uni.getStorageSync('type');
    }
    setType(value){
        uni.setStorageSync("type",value)
    }

};
export default new IPConfig();