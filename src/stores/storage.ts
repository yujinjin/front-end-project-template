/**
 * @file 跨页面临时数据 store
 * @description 使用 sessionStorage 保存页面路由参数，避免直接拼接过长 URL，并通过随机 ID 传递数据。
 */
import { defineStore } from "pinia";
import { randomId } from "@yujinjin/utils";
import logs from "@/services/logs";
import { getValue, setValue } from "@/services/local-storage";

/** 当前登录用户信息 */
interface LoginUserInfo {
    /** 登录用户号 */
    userName: string;

    /** 手机号 */
    phoneNumber: string;

    /** 邮箱 */
    email: string;

    /** 头像 */
    avatar: string;

    /** 性别 */
    gender: string;

    /** 过期时间 */
    expiredTime: number;

    /** 用户授权码 */
    authAccessCode: string;
}

export default defineStore("storage", {
    /**
     * 创建本地存储 store 的初始状态。
     * @returns 返回从 sessionStorage 恢复的页面路由临时数据。
     */
    state: () => {
        return {
            // 页面路由数据（页面URL传参内容太大会有限制，这里临时存储到sessionStorage到另外一个页面取用）
            pageRouteDatas: getValue("pageRouteDatas", 1) || {},
            // 当前用户登录信息
            loginUserInfo: <LoginUserInfo>{
                // isLogin: false, // 是否登录
                userName: "", // 用户名
                phoneNumber: "", // 手机号
                email: "", // 邮箱
                avatar: "", // 头像
                gender: "1", // 性别
                authAccessCode: "", // 用户授权码
                expiredTime: -1 // 过期时间
            },
            // 侧边菜单栏的折叠状态
            menuCollapseState: getValue("menuCollapseState") || false
            /*****
            // 示例数据1(简单获取)
            exampleData1: getValue("exampleData1", 1) as any,
            // 示例数据3(带有过期时间，需要走getters判断)
            exampleData3: getValue("exampleData3") as any
            ****/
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
        // 用户登录信息
        login({
            userName,
            phoneNumber,
            email,
            avatar,
            gender,
            token,
            expiredIn
        }: {
            userName: string;
            phoneNumber: string;
            email: string;
            avatar: string;
            gender: string;
            token: string;
            expiredIn: number;
        }) {
            // this.loginUserInfo.isLogin = true;
            this.loginUserInfo.userName = userName;
            this.loginUserInfo.phoneNumber = phoneNumber;
            this.loginUserInfo.email = email;
            this.loginUserInfo.avatar = avatar;
            this.loginUserInfo.gender = gender;
            this.loginUserInfo.authAccessCode = token;
            this.loginUserInfo.expiredTime = new Date().getTime() + expiredIn;
            setValue("loginUserInfo", { userName, phoneNumber, email, avatar, gender, authAccessCode: token, expiredTime: this.loginUserInfo.expiredTime });
        },
        // 判断当前用户是否登录
        isLogin() {
            if (this.loginUserInfo.expiredTime === -1) {
                // 初始化本地登录用户信息
                const localLoginUserInfo = getValue("loginUserInfo");
                if (!localLoginUserInfo || localLoginUserInfo.expiredTime < new Date().getTime()) {
                    this.loginUserInfo.expiredTime = 0;
                } else {
                    this.loginUserInfo.userName = localLoginUserInfo.userName;
                    this.loginUserInfo.phoneNumber = localLoginUserInfo.phoneNumber;
                    this.loginUserInfo.email = localLoginUserInfo.email;
                    this.loginUserInfo.avatar = localLoginUserInfo.avatar;
                    this.loginUserInfo.gender = localLoginUserInfo.gender;
                    this.loginUserInfo.authAccessCode = localLoginUserInfo.authAccessCode;
                    this.loginUserInfo.expiredTime = localLoginUserInfo.expiredTime;
                }
            }
            return this.loginUserInfo.expiredTime > 0 && this.loginUserInfo.expiredTime > new Date().getTime();
        },
        // 用户退出
        logout() {
            this.loginUserInfo.userName = "";
            this.loginUserInfo.phoneNumber = "";
            this.loginUserInfo.email = "";
            this.loginUserInfo.avatar = "";
            this.loginUserInfo.gender = "";
            this.loginUserInfo.authAccessCode = "";
            this.loginUserInfo.expiredTime = 0;
            setValue("loginUserInfo");
        },
        // 获取固定菜单数据列表(这里不做缓存)
        getFixedMenuData(): string[] | undefined {
            return getValue("fixedMenuList");
        },
        // 设置固定菜单数据列表(这里不做缓存)
        setFixedMenuData(menuIdList?: string[]) {
            // 删除本地固定菜单数据
            setValue("fixedMenuList", menuIdList);
        },
        // 设置侧边菜单栏的本地折叠状态(取缓存状态并存储本地)
        setMenuCollapseState(isCollapse: boolean) {
            this.menuCollapseState = isCollapse;
            setValue("menuCollapseState", isCollapse);
        },
        // 获取当前进入系统引导提示信息的版本值(这里不做缓存)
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
