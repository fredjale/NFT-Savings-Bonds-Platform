(define-constant ERR-NOT-AUTHORIZED u100)
(define-constant ERR-INVALID-PRINCIPAL u101)
(define-constant ERR-INVALID-MATURITY u102)
(define-constant ERR-INVALID-YIELD-RATE u103)
(define-constant ERR-INVALID-METADATA u104)
(define-constant ERR-BOND-ALREADY-EXISTS u105)
(define-constant ERR-BOND-NOT-FOUND u106)
(define-constant ERR-INVALID-ISSUER u107)
(define-constant ERR-MAX-BONDS-EXCEEDED u108)
(define-constant ERR-INVALID-FACE-VALUE u109)
(define-constant ERR-INVALID-COUPON-RATE u110)
(define-constant ERR-INVALID-ISSUE-DATE u111)
(define-constant ERR-INVALID-CURRENCY u112)
(define-constant ERR-INVALID-STATUS u113)
(define-constant ERR-INVALID-TENOR u114)
(define-constant ERR-INVALID-RATING u115)
(define-constant ERR-INVALID-COLLATERAL u116)
(define-constant ERR-INVALID-UPDATE-PARAM u117)
(define-constant ERR-ISSUER-NOT-VERIFIED u118)
(define-constant ERR-INVALID-MIN-ISSUE-AMOUNT u119)
(define-constant ERR-INVALID-MAX-ISSUE-AMOUNT u120)
(define-constant ERR-INVALID-INTEREST-COMPOUNDING u121)
(define-constant ERR-INVALID-REDEMPTION-PENALTY u122)
(define-constant ERR-INVALID-TRANSFER-FEE u123)
(define-constant ERR-INVALID-ORACLE u124)
(define-constant ERR-INVALID-GOVERNANCE-TOKEN u125)

(define-data-var next-bond-id uint u0)
(define-data-var max-bonds uint u10000)
(define-data-var issuance-fee uint u500)
(define-data-var admin-principal principal tx-sender)
(define-data-var nft-contract (optional principal) none)
(define-data-var yield-logger-contract (optional principal) none)

(define-map bonds
  uint
  {
    issuer: principal,
    face-value: uint,
    maturity-date: uint,
    yield-rate: uint,
    metadata: (string-utf8 256),
    issue-date: uint,
    currency: (string-utf8 10),
    status: bool,
    tenor: uint,
    rating: (string-utf8 10),
    collateral: uint,
    coupon-rate: uint,
    min-issue-amount: uint,
    max-issue-amount: uint,
    interest-compounding: bool,
    redemption-penalty: uint,
    transfer-fee: uint
  }
)

(define-map bonds-by-issuer
  principal
  (list 100 uint)
)

(define-map bond-updates
  uint
  {
    update-yield-rate: uint,
    update-metadata: (string-utf8 256),
    update-timestamp: uint,
    updater: principal
  }
)

(define-read-only (get-bond (id uint))
  (map-get? bonds id)
)

(define-read-only (get-bond-updates (id uint))
  (map-get? bond-updates id)
)

(define-read-only (get-bonds-by-issuer (issuer principal))
  (default-to (list) (map-get? bonds-by-issuer issuer))
)

(define-private (validate-principal (p principal))
  (ok (not (is-eq p 'SP000000000000000000002Q6VF78)))
)

(define-private (validate-face-value (value uint))
  (if (> value u0) (ok true) (err ERR-INVALID-FACE-VALUE))
)

(define-private (validate-maturity-date (date uint))
  (if (> date block-height) (ok true) (err ERR-INVALID-MATURITY))
)

(define-private (validate-yield-rate (rate uint))
  (if (and (> rate u0) (<= rate u2000)) (ok true) (err ERR-INVALID-YIELD-RATE))
)

(define-private (validate-metadata (meta (string-utf8 256)))
  (if (and (> (len meta) u0) (<= (len meta) u256)) (ok true) (err ERR-INVALID-METADATA))
)

(define-private (validate-issue-date (date uint))
  (if (<= date block-height) (ok true) (err ERR-INVALID-ISSUE-DATE))
)

(define-private (validate-currency (cur (string-utf8 10)))
  (if (or (is-eq cur "STX") (is-eq cur "USD") (is-eq cur "BTC")) (ok true) (err ERR-INVALID-CURRENCY))
)

(define-private (validate-tenor (tenor uint))
  (if (> tenor u0) (ok true) (err ERR-INVALID-TENOR))
)

(define-private (validate-rating (rating (string-utf8 10)))
  (if (<= (len rating) u10) (ok true) (err ERR-INVALID-RATING))
)

(define-private (validate-collateral (col uint))
  (if (>= col u0) (ok true) (err ERR-INVALID-COLLATERAL))
)

(define-private (validate-coupon-rate (rate uint))
  (if (<= rate u1000) (ok true) (err ERR-INVALID-COUPON-RATE))
)

(define-private (validate-min-issue-amount (min uint))
  (if (> min u0) (ok true) (err ERR-INVALID-MIN-ISSUE-AMOUNT))
)

(define-private (validate-max-issue-amount (max uint))
  (if (> max u0) (ok true) (err ERR-INVALID-MAX-ISSUE-AMOUNT))
)

(define-private (validate-interest-compounding (comp bool))
  (ok true)
)

(define-private (validate-redemption-penalty (pen uint))
  (if (<= pen u500) (ok true) (err ERR-INVALID-REDEMPTION-PENALTY))
)

(define-private (validate-transfer-fee (fee uint))
  (if (<= fee u100) (ok true) (err ERR-INVALID-TRANSFER-FEE))
)

(define-public (set-nft-contract (contract principal))
  (begin
    (try! (validate-principal contract))
    (asserts! (is-eq tx-sender (var-get admin-principal)) (err ERR-NOT-AUTHORIZED))
    (var-set nft-contract (some contract))
    (ok true)
  )
)

(define-public (set-yield-logger-contract (contract principal))
  (begin
    (try! (validate-principal contract))
    (asserts! (is-eq tx-sender (var-get admin-principal)) (err ERR-NOT-AUTHORIZED))
    (var-set yield-logger-contract (some contract))
    (ok true)
  )
)

(define-public (set-max-bonds (new-max uint))
  (begin
    (asserts! (is-eq tx-sender (var-get admin-principal)) (err ERR-NOT-AUTHORIZED))
    (asserts! (> new-max u0) (err ERR-INVALID-UPDATE-PARAM))
    (var-set max-bonds new-max)
    (ok true)
  )
)

(define-public (set-issuance-fee (new-fee uint))
  (begin
    (asserts! (is-eq tx-sender (var-get admin-principal)) (err ERR-NOT-AUTHORIZED))
    (asserts! (>= new-fee u0) (err ERR-INVALID-UPDATE-PARAM))
    (var-set issuance-fee new-fee)
    (ok true)
  )
)

(define-public (issue-bond
  (face-value uint)
  (maturity-date uint)
  (yield-rate uint)
  (metadata (string-utf8 256))
  (currency (string-utf8 10))
  (tenor uint)
  (rating (string-utf8 10))
  (collateral uint)
  (coupon-rate uint)
  (min-issue-amount uint)
  (max-issue-amount uint)
  (interest-compounding bool)
  (redemption-penalty uint)
  (transfer-fee uint)
)
  (let (
    (next-id (var-get next-bond-id))
    (current-max (var-get max-bonds))
    (nft-contr (unwrap! (var-get nft-contract) (err ERR-ISSUER-NOT-VERIFIED)))
    (logger-contr (unwrap! (var-get yield-logger-contract) (err ERR-ISSUER-NOT-VERIFIED)))
  )
    (asserts! (< next-id current-max) (err ERR-MAX-BONDS-EXCEEDED))
    (try! (validate-face-value face-value))
    (try! (validate-maturity-date maturity-date))
    (try! (validate-yield-rate yield-rate))
    (try! (validate-metadata metadata))
    (try! (validate-currency currency))
    (try! (validate-tenor tenor))
    (try! (validate-rating rating))
    (try! (validate-collateral collateral))
    (try! (validate-coupon-rate coupon-rate))
    (try! (validate-min-issue-amount min-issue-amount))
    (try! (validate-max-issue-amount max-issue-amount))
    (try! (validate-interest-compounding interest-compounding))
    (try! (validate-redemption-penalty redemption-penalty))
    (try! (validate-transfer-fee transfer-fee))
    (try! (stx-transfer? (var-get issuance-fee) tx-sender (var-get admin-principal)))
    (map-set bonds next-id
      {
        issuer: tx-sender,
        face-value: face-value,
        maturity-date: maturity-date,
        yield-rate: yield-rate,
        metadata: metadata,
        issue-date: block-height,
        currency: currency,
        status: true,
        tenor: tenor,
        rating: rating,
        collateral: collateral,
        coupon-rate: coupon-rate,
        min-issue-amount: min-issue-amount,
        max-issue-amount: max-issue-amount,
        interest-compounding: interest-compounding,
        redemption-penalty: redemption-penalty,
        transfer-fee: transfer-fee
      }
    )
    (map-set bonds-by-issuer tx-sender
      (unwrap! (as-max-len? (append (get-bonds-by-issuer tx-sender) next-id) u100) (err ERR-INVALID-UPDATE-PARAM))
    )
    (var-set next-bond-id (+ next-id u1))
    (print { event: "bond-issued", id: next-id, issuer: tx-sender })
    (ok next-id)
  )
)

(define-public (update-bond
  (bond-id uint)
  (new-yield-rate uint)
  (new-metadata (string-utf8 256))
)
  (let ((bond (map-get? bonds bond-id)))
    (match bond
      b
      (begin
        (asserts! (is-eq (get issuer b) tx-sender) (err ERR-NOT-AUTHORIZED))
        (try! (validate-yield-rate new-yield-rate))
        (try! (validate-metadata new-metadata))
        (map-set bonds bond-id
          (merge b {
            yield-rate: new-yield-rate,
            metadata: new-metadata
          })
        )
        (map-set bond-updates bond-id
          {
            update-yield-rate: new-yield-rate,
            update-metadata: new-metadata,
            update-timestamp: block-height,
            updater: tx-sender
          }
        )
        (print { event: "bond-updated", id: bond-id })
        (ok true)
      )
      (err ERR-BOND-NOT-FOUND)
    )
  )
)

(define-public (get-bond-count)
  (ok (var-get next-bond-id))
)

(define-public (is-bond-active (id uint))
  (match (map-get? bonds id)
    b (ok (get status b))
    (err ERR-BOND-NOT-FOUND)
  )
)