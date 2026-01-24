Select orderID
FROM {{ref('orders_fact')}}
WHERE revenue < 0