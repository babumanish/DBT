SELECT
    f.value:order_id::NUMBER AS ORDER_ID,
    f.value:order_date::TIMESTAMP_NTZ AS ORDER_DATE,
    f.value:customer.customer_id::STRING AS CUSTOMER_ID,
    f.value:customer.city::STRING AS CITY,
    f.value:customer.country::STRING AS COUNTRY,
    f.value:product.product_id::STRING AS PRODUCT_ID,
    f.value:product.product_name::STRING AS PRODUCT_NAME,
    f.value:product.category::STRING AS CATEGORY,
    f.value:quantity::NUMBER AS QUANTITY,
    f.value:unit_price::NUMBER AS UNIT_PRICE,
    f.value:payment_method::STRING AS PAYMENT_METHOD

FROM {{source ('raw', 'RAW_ORDER') }} r,
     LATERAL FLATTEN(input => r.raw_data:orders) f