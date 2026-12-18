/**
 * @file 跨页面临时数据 store
 * @description 使用 sessionStorage 保存页面路由参数，避免直接拼接过长 URL，并通过随机 ID 传递数据。
 */
import { defineStore } from "pinia";
import { randomId } from "@yujinjin/utils";
import logs from "@/services/logs";
import { getValue, setValue } from "@/services/local-storage";

export default defineStore("storage", {
    /**
     * 创建本地存储 store 的初始状态。
     * @returns 返回从 sessionStorage 恢复的页面路由临时数据。
     */
    state: () => {
        return {
            // URL 长度受浏览器限制，跨页面参数通过 sessionStorage 和短 ID 传递。
            pageRouteDatas: getValue("pageRouteDatas", 1) || {}
        };
    },
    actions: {
        /**
         * 根据临时 ID 获取跨页面路由数据副本。
         * @param id setPageRouteData 返回的临时数据 ID。
         * @returns 返回深拷贝后的路由数据；ID 不存在时返回 undefined。
         */
        getPageRouteData(id: string) {
            if (!Object.prototype.hasOwnProperty.call(this.pageRouteDatas, id)) {
                return undefined;
            }
            return JSON.parse(JSON.stringify(this.pageRouteDatas[id]));
        },
        /**
         * 存储跨页面传递的路由数据并生成临时 ID。
         * @param data 需要临时保存的路由数据，必须可 JSON 序列化。
         * @returns 保存成功返回随机 ID；序列化失败时返回空字符串。
         */
        setPageRouteData(data: Record<string, any> | Array<Record<string, any>> | string) {
            const id = randomId();
            try {
                this.pageRouteDatas[id] = JSON.parse(JSON.stringify(data));
            } catch (error) {
                logs.warn(error);
                return "";
            }
            // 持久化完整路由数据表，确保新页面可以在刷新后继续按 ID 读取临时参数。
            setValue("pageRouteDatas", this.pageRouteDatas, 1);
            return id;
        },
        /**
         * 获取当前系统引导提示已记录的版本值。
         * @returns 返回本地存储中的版本值；未记录时返回 undefined。
         */
        getSystemTourVersionValue(): string | undefined {
            return getValue("systemTourVersionValue");
        },
        /**
         * 设置当前系统引导提示的版本值。
         * @param value 已展示或确认的引导版本。
         * @returns 无返回值；数据直接写入本地存储。
         */
        setSystemTourVersionValue(value: string) {
            setValue("systemTourVersionValue", value);
        },
        /**
         * 判断因资源加载失败而尝试刷新页面的冷却时间是否已过期。
         * @returns 未设置冷却时间或当前时间超过冷却时间时返回 true。
         */
        isExpireForTryReloadTime(): boolean {
            const tryReloadTime = getValue("tryReloadTime", 1);
            // 未记录时间表示首次加载，已记录时间只有过期后才允许再次刷新。
            return !tryReloadTime || tryReloadTime < Date.now();
        },
        /**
         * 设置资源加载失败自动刷新页面的冷却过期时间。
         * @returns 无返回值；会在 sessionStorage 中记录 30 分钟后的时间戳。
         */
        setTryReloadTimeValue() {
            // 资源加载失败后的刷新需要冷却 30 分钟，避免异常环境下循环刷新页面。
            setValue("tryReloadTime", Date.now() + 30 * 60 * 1000, 1);
        }
    }
});
