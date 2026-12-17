const BASE = "https://affiliate.shopee.co.th";

export class ShopeeApiError extends Error {
  constructor(message, code, raw = null) {
    super(message);
    this.name = "ShopeeApiError";
    this.code = code;
    this.raw = raw;
  }
}

export function extractCsrfToken(cookie = "") {
  if (!cookie || typeof cookie !== "string") return "";
  const match = cookie.match(/(?:^|;\s*)(?:csrftoken|csrf_token)=([^;]+)/i);
  return match ? decodeURIComponent(match[1].trim()) : "";
}

export function extractSzToken(cookie = "") {
  if (!cookie || typeof cookie !== "string") return "";
  const match = cookie.match(/(?:^|;\s*)shopee_webUnique_ccd=([^;]+)/i);
  return match ? decodeURIComponent(match[1].trim()) : "";
}

function buildHeaders(cookie, customHeaders = {}) {
  const csrfToken = customHeaders?.["csrf-token"] || extractCsrfToken(cookie);
  const szToken = customHeaders?.["af-ac-enc-sz-token"] || extractSzToken(cookie);

  const baseHeaders = {
    accept: "application/json, text/plain, */*",
    "accept-language": "th,en;q=0.9",
    dnt: "1",
    "affiliate-program-type": "1",
    cookie: cookie.trim(),
    origin: BASE,
    referer: `${BASE}/offer/custom_link`,
    priority: "u=1, i",
    "user-agent":
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/155.0.0.0 Safari/537.36",
    "sec-ch-ua": '"Google Chrome";v="155", "Chromium";v="155", "Not(A:Brand";v="24"',
    "sec-ch-ua-mobile": "?0",
    "sec-ch-ua-platform": '"Windows"',
    "sec-fetch-dest": "empty",
    "sec-fetch-mode": "cors",
    "sec-fetch-site": "same-origin",
    "sec-fetch-storage-access": "active",
    // Standard security headers from Shopee HAR
    "af-ac-enc-dat": "531684d11674eb2d",
    "x-sz-sdk-version": "1.12.21",
    "x-sap-ri": "575cdf6aeb1270965cb81e3605018bc12269b209f6d83faacda7",
    "x-sap-sec":
      "YT36cFXfby9VjgRXiyAXigbX7yFeiyzXXyThia2XU4FPizuXZyFAib5X2yAPig5XVyFjifzX0TFqiz2XlyTria5XW4FVix5XYyTxig6XWdTcij5XadT8ijzXV4ALiypXgyTViirXR4AzibRXGyAKifRXbyTdiaHXCyFDibbX+yA5ijAX14TciyAXsyVXiyAXiyX2BH3niyAXcfEZYgENidAXiyAXW0g77jauidAX8yuXibW7ATwXiGzx8yVXiyAXVTVXiaA/iyFYS9z8iyAXbhwLuyAXiCz8iyAHi4AXBqRD6yAXim4uiTAXTyuXiyAXA77ydUZOiyAX2lhKZ725iTAXiyF3WcA9iyAN6TTclQlhocO8ixK2idAXiyFh3l5WiyDuiTAXiwbI4Cw7h+jVrB4xiyDdSC5XiyTxOma3Y0Yqu6ncj/5cXlpyvCp00+lyjzMIDwZB/LJp42oB9ca8w1ZWGcSguk+HTo8oLrL/dB0/be7HIlJ9OUk4aK0klnP2bKJJ/sYCP+lH77HGZ40kV4/G7k9tktE8HrasUHS/2G1k9Q1Fif6Xrsd8WmlR0cY+1n5kbCnf7xI+J2pwwBP/FRmZScMxOmdr6PRlDYM6OxvWiN33DBr+KKU65vl+EYcRk475T8Rk5c6WzUCMNxZIZjt0e8zCyiMliHit7Pc+XdrlU1yVPVLXJkN0tM3IRNRlEu+xUChp/zK7MjE9u9Qr8eSYfyAXiZOzTgNd4vIbjyAXif7/5tMEiyAXEFJ9owhCNaFi3RFP4Sbx26SiWmVHzjX/du364dARnYBO4Hd5qkoYZqlKTyw+yKbUSUW2f97OesDHe5hXqwDh9om7BMh7oxhsft/jhOZSTHu+V05Um0f3Rjda7HPWPKLh9Mke7qkd5DhFi9WViHAnAIi/QY4mmSBICzFeF1WkWIJrZ4NGHbGoxr7CRKIq43yOiOe3S4UjiXmJ0z3/MvclFO5M8ZR40RorHZWbPbYbG4AAiyAXIpCEudRXiyF15Pbciws977EXtJNXiyAXiyAXiyAXiyTziyAXExAxWgxVroQlQc+pmocJsoMnbldkrqK1eq6xVNUbNsQGc85MiuQvL1PmnmzWJwe6Bw4+wgGTcnDGQBoXi2BvSoe+tXpWPbKcp2pDbzKVKex7JOrSiyAXiyAXiyAXiyAXzdAXiwJuZB+xN1/+JYAstjcbBKFlMFwhXSzXilzXiyF9BORNTwQb76lbZBwnkuhBIwddZym1JxJqIJRcjaBY3whttBAXiyAXxyAXiwQCtFXnIpJBMu4pqTxzJKxbJB56jS/w71LVnFjDIphRI70kqjDaBe8vJm6Mfp3U71FunOwXMu/IiyAXiy5XiyAWDw46dKBENTAXiyAXiyAXwTAXiGkJYSC5rBmdlgOsTI+iRooJh3YXDWsQjd/0mdN98GdLBqAFfXbXiyAuiyAX/n7wjmnHhSjuiyAXaF9OxWa4qcXXiyAX",
  };

  if (csrfToken) {
    baseHeaders["csrf-token"] = csrfToken;
  }
  if (szToken) {
    baseHeaders["af-ac-enc-sz-token"] = szToken;
  }

  if (customHeaders && typeof customHeaders === "object") {
    for (const [k, v] of Object.entries(customHeaders)) {
      if (v && typeof v === "string") {
        baseHeaders[k.toLowerCase()] = v;
      }
    }
  }

  return baseHeaders;
}

/**
 * Validates cookie and retrieves user affiliate profile
 */
export async function getProfile(cookie, customHeaders = {}) {
  const url = `${BASE}/api/v3/user/profile`;
  const res = await fetch(url, {
    method: "GET",
    headers: buildHeaders(cookie, customHeaders),
  });

  if (!res.ok) {
    throw new ShopeeApiError(`Shopee server returned HTTP ${res.status}`, res.status);
  }

  const json = await res.json();
  if (json.code !== 0) {
    throw new ShopeeApiError(json.msg || "Profile lookup failed (Cookie may be invalid or expired)", json.code, json);
  }

  return {
    name: json.data?.name || json.data?.shopee_user_name || "บัญชี Shopee",
    affiliate_id: String(json.data?.affiliate_id || ""),
    raw: json.data,
  };
}

const BATCH_CUSTOM_LINK_QUERY = `
query batchGetCustomLink($linkParams: [CustomLinkParam!], $sourceCaller: SourceCaller){
  batchCustomLink(linkParams: $linkParams, sourceCaller: $sourceCaller){
    shortLink
    longLink
    failCode
  }
}
`;

function validateShopeeLink(value) {
  try {
    const url = new URL(value);
    const hostname = url.hostname.toLowerCase();
    if (url.protocol !== "https:" || !(hostname === "shopee.co.th" || hostname.endsWith(".shopee.co.th"))) {
      return "กรุณาใช้ลิงก์ HTTPS จาก Shopee ประเทศไทย";
    }
    if (url.username || url.password) return "ลิงก์นี้มีข้อมูลผู้ใช้ที่ไม่รองรับ";
    return "";
  } catch {
    return "รูปแบบลิงก์ไม่ถูกต้อง กรุณาวาง URL ของ Shopee แบบเต็ม";
  }
}

function failedResult(originalLink, statusText, failCode = null, subIds = {}) {
  return {
    originalLink,
    shortLink: "",
    longLink: "",
    failCode,
    statusText,
    success: false,
    type: "error",
    subIds: { ...subIds },
  };
}

/**
 * Generate custom affiliate links in batch
 */
export async function generateCustomLinks(storeData, originalLinks, subIds = {}, customHeaders = {}) {
  const cookie = typeof storeData === "string" ? storeData : storeData.cookie;

  if (!cookie || typeof cookie !== "string") {
    throw new ShopeeApiError("ไม่พบค่า Cookie ของร้านค้าที่เลือก", 400);
  }

  const links = originalLinks.map((link) => (typeof link === "string" ? link.trim() : ""));
  if (links.every((link) => !link)) {
    return [];
  }

  const advancedLinkParams = {};
  if (subIds.subId1) advancedLinkParams.subId1 = String(subIds.subId1).trim();
  if (subIds.subId2) advancedLinkParams.subId2 = String(subIds.subId2).trim();
  if (subIds.subId3) advancedLinkParams.subId3 = String(subIds.subId3).trim();
  if (subIds.subId4) advancedLinkParams.subId4 = String(subIds.subId4).trim();
  if (subIds.subId5) advancedLinkParams.subId5 = String(subIds.subId5).trim();

  const results = new Array(links.length);
  const eligible = [];
  links.forEach((link, index) => {
    if (!link) {
      results[index] = failedResult(link, "ลิงก์ว่าง", "EMPTY_LINK", advancedLinkParams);
      return;
    }
    const validationError = validateShopeeLink(link);
    if (validationError) {
      results[index] = failedResult(link, validationError, "INVALID_LINK", advancedLinkParams);
      return;
    }
    eligible.push({ link, index });
  });

  const CHUNK_SIZE = 15;

  for (let i = 0; i < eligible.length; i += CHUNK_SIZE) {
    const chunk = eligible.slice(i, i + CHUNK_SIZE);

    const linkParams = chunk.map((orig) => ({
      originalLink: orig.link,
      advancedLinkParams,
    }));

    const payload = {
      operationName: "batchGetCustomLink",
      query: BATCH_CUSTOM_LINK_QUERY,
      variables: {
        linkParams,
        sourceCaller: "CUSTOM_LINK_CALLER",
      },
    };

    const headers = buildHeaders(cookie, customHeaders);
    headers["content-type"] = "application/json; charset=UTF-8";

    let batchList = null;
    let requestError = "Shopee ไม่ส่งผลลัพธ์กลับมา กรุณาลองใหม่";

    try {
      const res = await fetch(`${BASE}/api/v3/gql?q=batchCustomLink`, {
        method: "POST",
        headers,
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(20000),
      });

      if (!res.ok) {
        requestError = `Shopee ตอบกลับ HTTP ${res.status}`;
      } else {
        const data = await res.json();
        if (Array.isArray(data.data?.batchCustomLink)) {
          batchList = data.data.batchCustomLink;
        } else if (Number(data.error) === 90309999) {
          requestError = "Shopee ปฏิเสธคำขอ (90309999): ลายเซ็นความปลอดภัยของคำขอไม่ผ่านหรือหมดอายุ";
        } else if (data.errors?.length || data.error) {
          requestError = data.error
            ? `Shopee ปฏิเสธคำขอสร้างลิงก์ (รหัส ${String(data.error).slice(0, 40)})`
            : "Shopee ตอบกลับ GraphQL error โดยไม่มีผลลัพธ์ลิงก์";
        }
      }
    } catch (fetchErr) {
      requestError = fetchErr.name === "TimeoutError" || fetchErr.name === "AbortError"
        ? "หมดเวลารอ Shopee ตอบกลับ กรุณาลองใหม่"
        : "เชื่อมต่อ Shopee ไม่สำเร็จ กรุณาตรวจสอบอินเทอร์เน็ตแล้วลองใหม่";
      console.warn("Shopee custom-link request failed:", fetchErr.message);
    }

    chunk.forEach((entry, idx) => {
      const item = batchList?.[idx];
      const shortLink = typeof item?.shortLink === "string" ? item.shortLink.trim() : "";
      const invalidShortLink = shortLink && validateShopeeLink(shortLink);
      if (item && (item.failCode === 0 || item.failCode === "0") && shortLink && !invalidShortLink) {
        results[entry.index] = {
          originalLink: entry.link,
          shortLink,
          longLink: typeof item.longLink === "string" ? item.longLink : "",
          failCode: 0,
          statusText: "สำเร็จ",
          success: true,
          type: "short",
          subIds: { ...advancedLinkParams },
        };
      } else {
        const failCode = item?.failCode ?? null;
        const statusText = item
          ? (invalidShortLink
            ? "Shopee ส่ง Short Link ที่รูปแบบไม่ถูกต้อง"
            : (failCode === 0 || failCode === "0"
              ? "Shopee ไม่ได้ส่ง Short Link กลับมา"
              : failCode == null
                ? "Shopee ส่งผลลัพธ์ไม่ครบถ้วน กรุณาลองใหม่"
                : `Shopee ไม่สามารถสร้างลิงก์นี้ได้ (รหัส ${failCode})`))
          : requestError;
        results[entry.index] = failedResult(entry.link, statusText, failCode, advancedLinkParams);
      }
    });
  }

  return results;
}
