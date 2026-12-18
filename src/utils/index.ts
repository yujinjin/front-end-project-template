/**
 * @file 通用字符串工具
 * @description 提供可复用的正则字面量转义能力，避免用户输入直接拼接正则表达式。
 */
import { changeUrlParameter } from "@yujinjin/utils";

/**
 * 转义字符串中的正则特殊字符，便于安全拼接为字面量正则片段。
 * @param string 待转义字符串，默认空字符串。
 * @returns 返回转义后的字符串；连字符会额外转义为 \\x2d 避免字符组歧义。
 */
export function escapeStringRegexp(string = "") {
    // 转义所有正则元字符，避免用户输入改变匹配规则；连字符使用十六进制形式兼容字符组场景。
    return string.replace(/[|\\{}()[\]^$+*?.]/g, "\\$&").replace(/-/g, "\\x2d");
}

// 是否是外部菜单链接
export function isExternalLink(url: string) {
    // return !!url.match(new RegExp("^http(s?)://")) && !url.match(new RegExp("^http(s?)://" + window.location.host));
    return new RegExp("^http(s?)://").test(url) || !new RegExp("^/").test(url);
}

/**
 * 外部链接路由路径
 * @params menuId 菜单ID
 * @params pageId 页面ID
 */
export function externalRoutePath({ menuId, pageId }: { menuId?: string; pageId?: string }) {
    if (menuId) {
        return "/external/" + menuId;
    }
    return "/external?pageId=" + pageId;
}

/**
 * 中转页链接路由路径
 * @params menuId 菜单ID
 * @params pageId 页面ID
 */
export function transitRoutePath({ pageIndex, fromRoutePath }: { pageIndex?: number; fromRoutePath?: string }) {
    if (pageIndex || pageIndex === 0) {
        return "/transit?fromPageIndex=" + pageIndex;
    }
    return "/external?fromRoutePath=" + fromRoutePath;
}

/**
 * 内部链接路由路径
 * @params url 当前地址
 * @params menuId 菜单ID
 * @params pageId 页面ID
 */
export function innerRoutePath(url: string, { menuId, pageId }: { menuId?: string; pageId?: string }) {
    url = url.replace(new RegExp("^http(s?)://" + window.location.host), "");
    if (menuId) {
        url = changeUrlParameter(url, "menuId", menuId);
    } else {
        url = changeUrlParameter(url, "pageId", pageId);
    }
    return url;
}
