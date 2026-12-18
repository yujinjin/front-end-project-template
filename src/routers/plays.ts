/**
 * @file 示例页面路由
 * @description 集中维护缓存、参数路由、图标和订单列表演示页面，并按访问时机懒加载组件。
 */
import { type RouteRecordRaw } from "vue-router";

export default <Array<RouteRecordRaw>>[
    /** 页面缓存示例：验证路由切换后页面状态的缓存行为。 */
    {
        name: "play-cache",
        path: "/play/cache",
        /**
         * 懒加载页面缓存示例组件。
         * @returns 返回页面缓存示例组件加载 Promise。
         */
        component: () => import("@/views/plays/cache/index.vue")
    },
    /** 参数详情示例：验证同一路由接收不同参数时的页面展示。 */
    {
        name: "play-details",
        path: "/play/details",
        /**
         * 懒加载多参数详情缓存示例组件。
         * @returns 返回详情示例组件加载 Promise。
         */
        component: () => import("@/views/plays/details/index.vue")
    },
    /** 图标列表示例：展示项目内可用 SVG 图标和图标名称。 */
    {
        name: "play-icon-list",
        path: "/play/icon-list",
        /**
         * 懒加载图标列表示例组件。
         * @returns 返回图标列表组件加载 Promise。
         */
        component: () => import("@views/plays/icon-list/index.vue")
    },
    /** 订单列表示例：展示搜索、表格、详情、编辑和导出流程。 */
    {
        name: "play-order-list",
        path: "/play/order-list",
        /**
         * 懒加载订单列表示例组件。
         * @returns 返回订单列表组件加载 Promise。
         */
        component: () => import("@views/plays/order-list/index.vue")
    }
];
