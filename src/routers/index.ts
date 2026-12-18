/**
 * @file 应用路由配置
 * @description 创建 history 路由、注册业务路由和兜底页面，并集中处理动态资源加载失败。
 */
import { type RouteRecordRaw, type Router, createRouter, createWebHashHistory, createWebHistory } from "vue-router";
import { ElMessage } from "element-plus";
import system from "./system";
import others from "./others";
import plays from "./plays";
import config from "@/config";
import { storageStore, eventsStore } from "@/stores";

/**
 * 创建应用路由实例并注册全局路由守卫。
 * @returns 返回配置好 history、业务路由、兜底路由和错误处理的 Router 实例。
 */
export default function (): Router {
    const dataStorages = storageStore();
    const dataEvents = eventsStore();
    const router: Router = createRouter({
        // hash 模式需要把项目子路径作为 hash 基础路径，history 模式则交给服务器根路径回退处理。
        history: config.isWebHash ? createWebHashHistory(config.projectContentPath ? config.projectContentPath + "/" : "") : createWebHistory(config.projectContentPath || "/"), // HTML5 hash模式 |history模式
        routes: <Array<RouteRecordRaw>>[
            {
                path: "/",
                component: () => import("@views/home/index.vue"),
                children: [...system, ...others, ...plays]
            },
            {
                path: "/login",
                name: "login", // 登录页
                meta: {
                    requireAuth: false
                },
                component: () => import("@views/login.vue")
            },
            {
                path: "/:pathMatch(.*)*",
                name: "not-found",
                meta: {
                    requireAuth: false
                },
                component: () => import("@views/error/not-found.vue")
            },
            {
                path: "/outside/home",
                name: "outside-home", // 外部页面（测试专用）
                meta: {
                    requireAuth: false
                },
                component: () => import("@views/outside/home.vue")
                // component: outsideHome
            },
            {
                path: "/outside/about",
                name: "outside-about", // 外部页面（测试专用）
                meta: {
                    requireAuth: false
                },
                component: () => import("@views/outside/about.vue")
            }
        ],
        /**
         * 路由切换后重置滚动位置。
         * @returns 返回页面左上角滚动坐标。
         */
        scrollBehavior: () => ({ left: 0, top: 0 }),
        strict: true
    });
    /**
     * 全局前置路由守卫入口。
     * @param to 即将进入的目标路由。
     * @returns 当前固定返回 true，保留给登录鉴权等业务扩展。
     */
    router.beforeEach(to => {
        if (to.meta.requireAuth !== false && !dataStorages.isLogin()) {
            // 未登录的用户进入了需要登录的页面, 全局触发去登录事件
            dataEvents.trigger({ eventName: "gotoLogin", args: [to.fullPath] });
            // 取消当前的导航
            return false;
        }
        return true;
    });
    /**
     * 全局后置路由钩子入口。
     * @returns 无返回值；当前保留给埋点、标题更新等业务扩展。
     */
    router.afterEach(() => {
        // 当前无统一的标题或埋点副作用，保留钩子以便后续集中接入。
    });

    /**
     * @description 监听路由错误，正则匹配对应的错误消息后，自动刷新界面
     * 解决前端发版出现-跳转路由页面加载该页面js、css文件404时，触发router.onError的场景
     * 为了避免在特殊情况下服务器丢失资源导致无限报错刷新，这里做了进一步控制判断（半个小时内只会刷新一次）
     * @param error 路由加载或导航过程中抛出的错误对象。
     * @returns 无返回值；命中动态资源加载失败且冷却时间过期时会提示并刷新页面。
     */
    router.onError(error => {
        // 仅匹配动态 chunk/CSS 加载失败文案，避免普通导航错误触发整页刷新。
        const pattern =
            /Loading( CSS)? chunk (\S)+ failed|Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module|Unable to preload CSS/g;
        const isChunkLoadFailed = error.message.match(pattern);
        if (isChunkLoadFailed && dataStorages.isExpireForTryReloadTime()) {
            ElMessage({
                message: "系统已升级，正在刷新本地缓存，请稍候...",
                type: "warning",
                duration: 1500,
                offset: 60
            });
            dataStorages.setTryReloadTimeValue();
            setTimeout(() => {
                location.reload();
            }, 1500);
        }
    });
    return router;
}
