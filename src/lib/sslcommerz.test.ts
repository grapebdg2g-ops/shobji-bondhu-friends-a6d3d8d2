import { describe, expect, test } from "bun:test";
import {
  checkValidation,
  gatewayUrl,
  initForm,
  readGatewayConfig,
  validationUrl,
} from "./sslcommerz";

const cfg = { storeId: "test", storePassword: "pw", live: false };

describe("sslcommerz", () => {
  test("off without both env values", () => {
    expect(readGatewayConfig({})).toBeNull();
    expect(readGatewayConfig({ SSLCOMMERZ_STORE_ID: "a" })).toBeNull();
    expect(readGatewayConfig({ SSLCOMMERZ_STORE_ID: "a", SSLCOMMERZ_STORE_PASSWORD: "b" })).toEqual(
      {
        storeId: "a",
        storePassword: "b",
        live: false,
      },
    );
    expect(
      readGatewayConfig({
        SSLCOMMERZ_STORE_ID: "a",
        SSLCOMMERZ_STORE_PASSWORD: "b",
        SSLCOMMERZ_LIVE: "true",
      })?.live,
    ).toBe(true);
  });

  test("init form has callbacks and amount", () => {
    const f = initForm(
      cfg,
      {
        orderNo: 7,
        total: 450,
        customerName: "রহিম",
        phone: "01711111111",
        district: "যশোর",
        address: "গ্রাম",
      },
      "KB7-ABC123",
      "https://app.example/",
    );
    expect(f.total_amount).toBe("450.00");
    expect(f.currency).toBe("BDT");
    expect(f.success_url).toBe("https://app.example/api/public/store-pay/success");
    expect(f.ipn_url).toBe("https://app.example/api/public/store-pay/ipn");
    expect(f.tran_id).toBe("KB7-ABC123");
  });

  test("gateway url only from sslcommerz on success", () => {
    expect(
      gatewayUrl({
        status: "SUCCESS",
        GatewayPageURL: "https://sandbox.sslcommerz.com/EasyCheckOut/x",
      }),
    ).toBe("https://sandbox.sslcommerz.com/EasyCheckOut/x");
    expect(
      gatewayUrl({ status: "FAILED", GatewayPageURL: "https://sandbox.sslcommerz.com/x" }),
    ).toBeNull();
    expect(gatewayUrl({ status: "SUCCESS", GatewayPageURL: "https://evil.example/x" })).toBeNull();
    expect(gatewayUrl(null)).toBeNull();
  });

  test("validation url uses the sandbox host", () => {
    expect(validationUrl(cfg, "V1")).toBe(
      "https://sandbox.sslcommerz.com/validator/api/validationserverAPI.php?val_id=V1&store_id=test&store_passwd=pw&format=json",
    );
  });

  test("accepts only valid payments for our transaction", () => {
    const ok = {
      status: "VALID",
      tran_id: "T1",
      val_id: "V1",
      amount: "450.00",
      currency_type: "BDT",
      card_type: "BKASH-BKash",
    };
    expect(checkValidation(ok, "T1")).toEqual({
      tranId: "T1",
      valId: "V1",
      amount: 450,
      card: "BKASH-BKash",
    });
    expect(checkValidation({ ...ok, status: "VALIDATED" }, "T1")?.amount).toBe(450);
    expect(checkValidation({ ...ok, status: "INVALID_TRANSACTION" }, "T1")).toBeNull();
    expect(checkValidation(ok, "T2")).toBeNull();
    expect(checkValidation({ ...ok, currency_type: "USD" }, "T1")).toBeNull();
    expect(checkValidation({ ...ok, amount: "abc" }, "T1")).toBeNull();
  });
});
