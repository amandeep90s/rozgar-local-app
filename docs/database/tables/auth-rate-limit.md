# `auth_rate_limits` (`AuthRateLimit`)

## Use case

Stores authentication rate-limit counters and their expiration times.

## Scalar fields

| Field       | Prisma type | Purpose                           |
| ----------- | ----------- | --------------------------------- |
| `key`       | `String`    | Primary identifier for the limit. |
| `attempts`  | `Int`       | Number of attempts recorded.      |
| `expiresAt` | `DateTime`  | Expiration time of the counter.   |

## Relations

- No Prisma relation is declared for this model.

## Constraints and indexes

- `key` is the primary key.
- An index on `expiresAt` supports expiry queries.

See the [database table index](./README.md) and
[Prisma schema](../../../packages/db/prisma/schema.prisma).
