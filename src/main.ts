import { type Pinia } from "pinia";
import { type Router } from "vue-router";
import { createApp, type App as VueApplication } from "vue";
import ElementPlus from "element-plus";
import zhCn from "element-plus/es/locale/lang/zh-cn";
import CMSComponents from "@yujinjin/cms-components";
import Appvue from "@/views/app.vue";
import config, { type Config } from "@/config";
import logs, { type Logs } from "@/services/logs";
import routers from "@/routers/";
import store from "@/stores/index";
// import components from "@/components/index";
import directives from "@/services/directives";
import plugins from "@/plugins/index";
import registerEvents from "@/services/register-events";
// import "../mock/test.js";
import "@style/element-variables.scss";
import "@yujinjin/cms-components/dist/index.css";
import "@style/index.scss";
import "@style/icomoon.css";

/**
 * @file 应用启动入口
 * @description 负责创建 Vue 应用、注册基础插件和全局能力，并在配置的容器中挂载应用。
 */
class AppMain {
    /** 构建环境注入的应用配置。 */
    config: Config;

    /** 全局日志服务，用于记录初始化和运行时异常。 */
    logs: Logs;

    /** 当前 Vue 应用实例，卸载前可能为空。 */
    vueAppInstance: VueApplication | null;

    /** Pinia 根实例。 */
    store: Pinia;

    /** 当前路由实例，创建 Vue 应用后赋值。 */
    router: Router | null;

    /**
     * 创建应用主入口实例并初始化基础配置引用。
     */
    constructor() {
        this.initConfig();
        this.config = config;
        this.logs = logs;
        this.store = store;
        this.router = null;
        this.vueAppInstance = null;
    }

    /**
     * 初始化项目运行配置。
     * @returns 无返回值；当前保留配置初始化扩展入口。
     */
    initConfig() {
        // 配置由构造函数直接引用，保留该入口用于未来启动前校验或扩展。
    }

    /**
     * 初始化应用，包括按需加载 mock、创建 Vue 实例并挂载。
     * @returns 无返回值；mock 开启时会先等待 mock 模块加载完成。
     */
    async init() {
        if (VITE_MOCK_DATA === "1") {
            await import("@/mock/index");
        }
        this.vueAppInstance = this.initVue();
        this.mount("#app");
    }

    /**
     * 创建并配置 Vue 应用实例。
     * @returns 返回已注册状态管理、路由、组件库、指令、插件和全局事件的 Vue 应用实例。
     */
    initVue(): VueApplication {
        const vueAppInstance = createApp(Appvue);
        // 调试模式开启 Vue 性能追踪，生产模式关闭以避免额外开销。
        vueAppInstance.config.performance = config.isDebug;
        if (!config.isDebug) {
            /**
             * 记录非调试模式下未被捕获的全局脚本错误。
             * @param errorMessage 错误信息。
             * @param scriptURI 出错脚本地址。
             * @param lineNumber 出错行号。
             * @param columnNumber 出错列号。
             * @param errorObj 原始错误对象。
             * @returns 无返回值；仅输出错误日志。
             */
            window.onerror = function (errorMessage, scriptURI, lineNumber, columnNumber, errorObj) {
                logs.error({ errorMessage, scriptURI, lineNumber, columnNumber, errorObj });
            };
            /**
             * 记录非调试模式下 Vue 运行时错误。
             * @param err Vue 捕获的错误对象。
             * @param vm 触发错误的组件实例。
             * @param info Vue 提供的错误来源说明。
             * @returns 无返回值；仅输出错误日志。
             */
            vueAppInstance.config.errorHandler = function (err, vm, info) {
                logs.error(JSON.stringify({ message: "Vue errorHandler:" + err, type: info }));
            };
        }
        vueAppInstance.use(this.store);
        vueAppInstance.use(ElementPlus, { locale: zhCn });
        vueAppInstance.use(CMSComponents);
        this.router = routers();
        vueAppInstance.use(this.router);
        // 指令、插件和事件在此集中注册，保证所有页面共享同一套运行时能力。
        Object.keys(directives).forEach(key => {
            vueAppInstance.directive(key, directives[key]);
        });
        // 挂载全局 Loading 方法，必须在页面组件挂载前完成，避免首屏请求无法使用统一 Loading。
        plugins(vueAppInstance);
        // 注册登录和退出登录事件，统一收敛跨页面事件入口，具体业务跳转仍由事件处理器决定。
        registerEvents(this.router);
        return vueAppInstance;
    }

    /**
     * 将 Vue 应用挂载到指定容器。
     * @param container 容器选择器或 DOM 元素；传入 DOM 元素时会查找其内部的 #app。
     * @returns 无返回值；依赖 vueAppInstance 已初始化。
     */
    mount(container: string | HTMLElement) {
        this.vueAppInstance!.mount(typeof container === "string" ? container : container.querySelector("#app"));
    }

    /**
     * 卸载当前 Vue 应用实例。
     * @returns 无返回值；依赖 vueAppInstance 已初始化。
     */
    unmount() {
        this.vueAppInstance!.unmount();
    }
}
// 应用入口只创建一个 AppMain，确保配置、路由和状态实例在同一生命周期内复用。
const appMain = new AppMain();
appMain.init();

if (config.isDebug) {
    // 调试模式加全局模式
    window.appMain = appMain;
}
