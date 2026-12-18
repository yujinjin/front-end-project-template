/**
 * @file 系统自定义组件插件入口
 * @description 为应用保留统一的组件注册位置，后续新增全局组件时只需在此安装。
 */
import { type App } from "vue";

export default {
    /**
     * 安装项目自定义组件插件。
     * @param vueAppInstance 当前 Vue 应用实例。
     * @param options 组件插件扩展配置，当前暂未使用。
     * @returns 无返回值；后续自定义组件会在此处注册到应用实例。
     */
    install: function (vueAppInstance: App, options?: Record<string, any>) {
        // 当前暂无需要全局注册的组件，保留插件入口供应用统一安装。
    }
};
