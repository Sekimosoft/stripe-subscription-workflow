from app.models.schemas import SubscriptionEvent, SubscriptionRecord, SubscriptionState


class SubscriptionStore:
    def __init__(self) -> None:
        self._records: dict[str, SubscriptionRecord] = {}
        self._session_to_customer: dict[str, str] = {}

    def upsert_checkout(
        self,
        *,
        customer_id: str,
        email: str,
        plan_id: str,
        state: SubscriptionState,
        session_id: str,
        provider: str,
        correlation_id: str,
    ) -> SubscriptionRecord:
        current = self._records.get(customer_id)
        if current:
            updated = current.model_copy(
                update={
                    "email": email,
                    "plan_id": plan_id,
                    "state": state,
                    "session_id": session_id,
                    "provider": provider,
                    "correlation_id": correlation_id,
                }
            )
            self._records[customer_id] = updated
        else:
            updated = SubscriptionRecord(
                customerId=customer_id,
                email=email,
                planId=plan_id,
                state=state,
                sessionId=session_id,
                provider=provider,
                correlationId=correlation_id,
            )
            self._records[customer_id] = updated

        self._session_to_customer[session_id] = customer_id
        return updated

    def get(self, customer_id: str) -> SubscriptionRecord | None:
        return self._records.get(customer_id)

    def get_customer_id_by_session(self, session_id: str) -> str | None:
        return self._session_to_customer.get(session_id)

    def update_state(
        self,
        *,
        customer_id: str,
        new_state: SubscriptionState,
        event: SubscriptionEvent,
    ) -> SubscriptionRecord:
        record = self._records[customer_id]
        record.state = new_state
        record.events.append(event)
        self._records[customer_id] = record
        return record

    def add_event_only(self, customer_id: str, event: SubscriptionEvent) -> SubscriptionRecord:
        record = self._records[customer_id]
        record.events.append(event)
        self._records[customer_id] = record
        return record

    def clear(self) -> None:
        self._records.clear()
        self._session_to_customer.clear()


class ProcessedEventStore:
    def __init__(self) -> None:
        self._event_ids: set[str] = set()

    def add(self, event_id: str) -> None:
        self._event_ids.add(event_id)

    def contains(self, event_id: str) -> bool:
        return event_id in self._event_ids

    def clear(self) -> None:
        self._event_ids.clear()


subscription_store = SubscriptionStore()
processed_event_store = ProcessedEventStore()
