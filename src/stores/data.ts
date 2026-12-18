/**
 * @file 页面临时数据与按钮权限 store
 * @description 保存跨组件共享的临时数据和权限映射，更新 action 只修改当前 Pinia 状态。
 */
import { defineStore } from "pinia";

interface LocationInfo {
    /** 是否显示侧边栏 */
    isShowSideBar: boolean;
}

export default defineStore("data", {
    /**
     * 创建数据 store 的初始状态。
     * @returns 返回站点临时数据和按钮权限状态。
     */
    state: () => ({
        // 临时数据用于页面间共享，不承担长期持久化职责。
        locationInfo: <LocationInfo>{
            isShowSideBar: true
        },
        // 页面 code 到可执行操作 code 的映射。
        buttonPermissions: {} as Record<string, string[]>
    }),
    actions: {
        /**
         * 批量修改站点临时数据字段。
         * @param data 待更新字段集合，每项包含 locationInfo 的 key 和对应 value。
         * @returns 无返回值；传入空数组时不会改变状态。
         */
        updateLocationInfo(data: Array<{ key: keyof LocationInfo; value: LocationInfo[keyof LocationInfo] }>) {
            data.forEach(item => {
                this.locationInfo[item.key] = item.value;
            });
        },
        /**
         * 更新站点临时数据中的单个字段。
         * @param params 更新参数。
         * @param params.key locationInfo 字段名。
         * @param params.value 对应字段的新值。
         * @returns 无返回值；会直接更新 Pinia 状态。
         */
        batchUpdateLocationInfo({ key, value }: { key: keyof LocationInfo; value: LocationInfo[keyof LocationInfo] }) {
            this.locationInfo[key] = value;
        }
    }
});
