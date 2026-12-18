/**
 * @file 基础页面路由
 * @description 定义中台入口等非示例业务页面的懒加载路由。
 */

import { type RouteRecordRaw } from "vue-router";

export default <Array<RouteRecordRaw>>[
    /** 默认欢迎页：中台进入系统后的首页路径。 */
    {
        name: "welcome",
        path: "/",
        /**
         * 懒加载中台默认欢迎页面组件。
         * @returns 返回欢迎页组件加载 Promise。
         */
        component: () => import("@views/others/welcome.vue")
    },
    {
        name: "external", // 中台承接外部链接的页面
        path: "/external/:menuId(\\d+)?",
        component: () => import("@views/others/external.vue")
    },
    {
        name: "transit", // 中台中转页面（主要用来做菜单权限判断等功能）
        path: "/transit",
        component: () => import("@views/others/transit.vue")
    }
];
