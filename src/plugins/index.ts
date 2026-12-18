import { type App } from "vue";
import loading from "./loading";

/**
 * @file 系统级插件注册入口
 * @description 将全局 Loading 能力挂载到 Vue 应用实例，统一复用单例和计数关闭策略。
 *
 * 注册系统级自定义插件。
 * @param vueAppInstance 当前 Vue 应用实例。
 * @returns 无返回值；会挂载全局 loading 控制方法。
 */
export default function (vueAppInstance: App) {
    // Loading 全局插件引入
    /**
     * 安装全局 loading 方法到 Vue 应用实例。
     * @param app Vue 插件安装时传入的应用实例。
     * @returns 无返回值；会写入 globalProperties。
     */
    vueAppInstance.use(function (app) {
        app.config.globalProperties.$showLoading = loading.show;
        app.config.globalProperties.$hideLoading = loading.hide;
    });
}
