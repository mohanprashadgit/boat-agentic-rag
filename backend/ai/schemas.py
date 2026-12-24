from __future__ import annotations

from typing import Any, Literal, Optional
from pydantic import BaseModel, Field, model_validator


class ConversationTurn(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(..., max_length=2000)
    product_ids: list[str] = Field(default_factory=list)


class ShoppingContext(BaseModel):
    category: str | None = Field(None, max_length=80)
    product_type: str | None = Field(None, max_length=80)
    min_price: float | None = Field(None, ge=0, le=10000000)
    max_price: float | None = Field(None, ge=0, le=10000000)
    exclusive: bool = False
    features: list[str] = Field(default_factory=list, max_length=16)
    preferred_features: list[str] = Field(default_factory=list, max_length=16)
    recipient: str | None = Field(None, max_length=100)
    occasion: str | None = Field(None, max_length=100)
    use_case: str | None = Field(None, max_length=100)
    dial_shape: Literal["square", "round", "any"] | None = None
    connectivity: Literal["wired", "wireless", "any"] | None = None
    battery_priority: str | None = Field(None, max_length=60)
    sort_cheapest: bool = False
    product_ids: list[str] = Field(default_factory=list, max_length=8)
    asked_questions: list[str] = Field(default_factory=list, max_length=12)
    pending: str | None = Field(None, max_length=60)
    pending_upgrade: dict[str, Any] | None = None
    allow_above_budget: bool = False
    no_limit: bool = False
    preferred_language: str | None = Field(None, max_length=32)


class IntentDelta(BaseModel):
    action: Literal["recommendation", "details", "comparison", "clarification"]
    message_type: Literal[
        "clarification_answer",
        "customer_question",
        "ambiguous_response",
        "refusal",
        "correction",
        "preference_change",
        "casual_conversation",
        "new_request",
        "recommendation_or_comparison",
        "out_of_scope",
    ] = "clarification_answer"
    conversational_reply: str | None = None
    next_step: Literal[
        "answer_and_keep_pending",
        "clarify",
        "recommend",
        "compare",
        "details",
    ] | None = None
    reset_context: bool = False
    category: str | None = None
    product_type: str | None = None
    max_price: float | None = Field(None, ge=0, le=10000000)
    min_price: float | None = Field(None, ge=0, le=10000000)
    features: list[str] = Field(default_factory=list, max_length=12)
    preferred_features: list[str] = Field(default_factory=list, max_length=12)
    recipient: str | None = None
    occasion: str | None = None
    use_case: str | None = None
    dial_shape: Literal["square", "round", "any"] | None = None
    connectivity: Literal["wired", "wireless", "any"] | None = None
    skip_or_any: bool = False
    accept_upgrade: bool | None = None
    sort_cheapest: bool | None = None
    product_name: str | None = None


class ChatRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=1500)
    context: ShoppingContext | None = None
    selected_product_ids: list[str] = Field(default_factory=list, max_length=4)
    session_id: Optional[str] = Field(default=None, max_length=100)
    customer_id: Optional[str] = Field(default=None, max_length=100)
    history: list[ConversationTurn] = Field(default_factory=list, max_length=12)
    language: Optional[str] = Field(default=None, max_length=32)


class VerifiedProductCard(BaseModel):
    variant_id: str | None = None
    variant_title: str | None = None
    product_id: str
    name: str
    category: str
    price: float
    original_price: Optional[float] = None
    discount_percentage: Optional[float] = None
    rating: Optional[float] = None
    review_count: Optional[int] = None
    in_stock: Optional[bool] = None
    image_url: Optional[str] = None
    local_image_path: Optional[str] = None
    product_url: Optional[str] = None
    source_url: Optional[str] = None
    highlights: list[str] = Field(default_factory=list)
    specifications: dict[str, Any] = Field(default_factory=dict)
    recommendation_reason: Optional[str] = None
    fit_label: Optional[str] = None
    description: Optional[str] = None
    warranty: Optional[str] = None
    gallery_images: list[str] = Field(default_factory=list)
    variants: list[dict[str, Any]] = Field(default_factory=list)
    last_verified_at: Optional[str] = None


class ComparisonRow(BaseModel):
    label: str
    values: dict[str, str]


class ComparisonMatrix(BaseModel):
    products: list[VerifiedProductCard]
    rows: list[ComparisonRow]
    verdict: str = ""
    tradeoffs: dict[str, dict[str,list[str]]] = Field(default_factory=dict)
    summary_by_need: list[str] = Field(default_factory=list)


class SourceReference(BaseModel):
    product_id: str | None = None
    title: str
    source_url: Optional[str] = None
    source_table: str
    document_type: Optional[str] = None
    snippet: Optional[str] = None


class ExecutionStep(BaseModel):
    node: str
    status: Literal["completed", "skipped", "pending", "error"]
    duration_ms: float = 0.0
    detail: str = ""


class TokenUsageInfo(BaseModel):
    model: str
    prompt_tokens: int = 0
    completion_tokens: int = 0
    total_tokens: int = 0
    gemini_called: bool = False


class ChatResponse(BaseModel):
    response_type: Literal["clarification","recommendation","comparison","details","zero_results","support","greeting","blocked"] = "support"
    context: ShoppingContext = Field(default_factory=ShoppingContext)
    diagnostics: dict[str, Any] = Field(default_factory=dict)
    answer: str
    intent: str
    language: str
    products: list[VerifiedProductCard] = Field(default_factory=list)
    comparison: Optional[ComparisonMatrix] = None
    sources: list[SourceReference] = Field(default_factory=list)
    follow_up_suggestions: list[str] = Field(default_factory=list)
    preference_chips: list[dict[str, str]] = Field(default_factory=list)
    requirement_summary: list[dict[str, str]] = Field(default_factory=list)
    data_freshness: str
    retrieval_status: str
    execution_timeline: list[ExecutionStep] = Field(default_factory=list)
    token_usage: TokenUsageInfo
    limitation: Optional[str] = None
    error: Optional[str] = None


    @model_validator(mode="after")
    def matching_evidence(self):
        if self.response_type in ("support","greeting","blocked"):
            return self
        ids=[p.product_id for p in self.products]
        if len(set(ids)) != len(ids) or ids != [s.product_id for s in self.sources]:
            raise ValueError("Inconsistent shopping evidence")
        if self.response_type in ("clarification","zero_results") and ids:
            raise ValueError("Unexpected product cards")
        if self.response_type in ("recommendation","details") and not ids:
            raise ValueError("Missing verified cards")
        if self.response_type == "comparison":
            if not self.comparison or not 2<=len(ids)<=4 or self.comparison.products!=self.products:
                raise ValueError("Invalid comparison selection")
            if any(list(row.values)!=ids for row in self.comparison.rows):
                raise ValueError("Invalid comparison evidence")
        return self


class AgentTestRequest(BaseModel):
    query: str = Field(..., min_length=1, max_length=1000)
    history: list[ConversationTurn] = Field(default_factory=list, max_length=6)
