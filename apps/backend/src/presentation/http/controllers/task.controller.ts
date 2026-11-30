import {
  Body,
  Controller,
  Get,
  HttpCode,
  Inject,
  Param,
  Patch,
  Post,
  Query,
  Req,
} from '@nestjs/common';
import {
  ApiBody,
  ApiCookieAuth,
  ApiHeader,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { TASK_CATEGORIES, TASK_STATUSES } from '@shared/constants/index.js';
import type { JsonValue } from '../../../core/domain/Shared/exceptions/error-code.js';
import { CancelTaskUseCase } from '../../../core/use-cases/task/cancel-task.use-case.js';
import { CloseTaskUseCase } from '../../../core/use-cases/task/close-task.use-case.js';
import { CreateTaskUseCase } from '../../../core/use-cases/task/create-task.use-case.js';
import { GetTaskDetailUseCase } from '../../../core/use-cases/task/get-task-detail.use-case.js';
import { ListMyTasksUseCase } from '../../../core/use-cases/task/list-my-tasks.use-case.js';
import { ListOpenTasksUseCase } from '../../../core/use-cases/task/list-open-tasks.use-case.js';
import { PublishTaskUseCase } from '../../../core/use-cases/task/publish-task.use-case.js';
import { UpdateTaskUseCase } from '../../../core/use-cases/task/update-task.use-case.js';
import type { AppContext } from '../../../modules/app-context.js';
import { APP_CONTEXT } from '../../../modules/tokens.js';
import { ApiErrorResponses } from '../decorators/api-error-responses.js';
import { CreateTaskDto } from '../dto/task/create-task.dto.js';
import { ListTasksQueryDto } from '../dto/task/list-tasks-query.dto.js';
import { TaskDetailResponseDto } from '../dto/task/task-detail-response.dto.js';
import { TaskPaginatedResponseDto } from '../dto/task/task-paginated-response.dto.js';
import { TaskResponseDto } from '../dto/task/task-response.dto.js';
import { UpdateTaskDto } from '../dto/task/update-task.dto.js';
import { TaskMapper } from '../../mappers/task.mapper.js';
import type { HttpRequestLike } from '../request.js';
import { SessionHttpSupport } from '../session-http.support.js';

@ApiTags('Tasks')
@ApiCookieAuth('session-cookie')
@Controller('api/v1/tasks')
export class TaskController {
  constructor(
    @Inject(APP_CONTEXT) private readonly context: AppContext,
    @Inject(CreateTaskUseCase) private readonly createTask: CreateTaskUseCase,
    @Inject(PublishTaskUseCase) private readonly publishTaskUseCase: PublishTaskUseCase,
    @Inject(UpdateTaskUseCase) private readonly updateTaskUseCase: UpdateTaskUseCase,
    @Inject(CloseTaskUseCase) private readonly closeTaskUseCase: CloseTaskUseCase,
    @Inject(CancelTaskUseCase) private readonly cancelTaskUseCase: CancelTaskUseCase,
    @Inject(ListOpenTasksUseCase) private readonly listOpenTasksUseCase: ListOpenTasksUseCase,
    @Inject(GetTaskDetailUseCase) private readonly getTaskDetailUseCase: GetTaskDetailUseCase,
    @Inject(ListMyTasksUseCase) private readonly listMyTasksUseCase: ListMyTasksUseCase,
  ) {}

  @Post()
  @HttpCode(201)
  @ApiOperation({ operationId: 'tasks.create', summary: 'Create a task draft' })
  @ApiHeader({ name: 'x-csrf-token', required: true })
  @ApiHeader({ name: 'x-correlation-id', required: false })
  @ApiBody({ type: CreateTaskDto })
  @ApiResponse({ status: 201, description: 'Task draft created', type: TaskResponseDto })
  @ApiErrorResponses([400, 401, 403, 422, 500])
  async create(@Body() body: unknown, @Req() request: HttpRequestLike): Promise<JsonValue> {
    const session = await SessionHttpSupport.requireSession(this.context, request);
    const result = await this.createTask.execute(
      TaskMapper.toCreateInput(session.userId, body, request),
    );
    return TaskMapper.toResponse(result);
  }

  @Post(':taskId/publish')
  @HttpCode(200)
  @ApiOperation({ operationId: 'tasks.publish', summary: 'Publish a draft task' })
  @ApiParam({ name: 'taskId', type: String, format: 'uuid' })
  @ApiHeader({ name: 'x-csrf-token', required: true })
  @ApiHeader({ name: 'x-correlation-id', required: false })
  @ApiResponse({ status: 200, description: 'Task published', type: TaskResponseDto })
  @ApiErrorResponses([401, 403, 404, 409, 500])
  async publish(
    @Param('taskId') taskId: string,
    @Req() request: HttpRequestLike,
  ): Promise<JsonValue> {
    const session = await SessionHttpSupport.requireSession(this.context, request);
    const result = await this.publishTaskUseCase.execute({
      taskId,
      ownerId: session.userId,
      correlationId: TaskMapper.toCorrelationId(request),
    });
    return TaskMapper.toResponse(result);
  }

  @Patch(':taskId')
  @HttpCode(200)
  @ApiOperation({ operationId: 'tasks.update', summary: 'Update a draft or open task' })
  @ApiParam({ name: 'taskId', type: String, format: 'uuid' })
  @ApiHeader({ name: 'x-csrf-token', required: true })
  @ApiHeader({ name: 'x-correlation-id', required: false })
  @ApiBody({ type: UpdateTaskDto })
  @ApiResponse({ status: 200, description: 'Task updated', type: TaskResponseDto })
  @ApiErrorResponses([400, 401, 403, 404, 409, 422, 500])
  async update(
    @Param('taskId') taskId: string,
    @Body() body: unknown,
    @Req() request: HttpRequestLike,
  ): Promise<JsonValue> {
    const session = await SessionHttpSupport.requireSession(this.context, request);
    const result = await this.updateTaskUseCase.execute(
      TaskMapper.toUpdateInput(taskId, session.userId, body, request),
    );
    return TaskMapper.toResponse(result);
  }

  @Post(':taskId/close')
  @HttpCode(200)
  @ApiOperation({ operationId: 'tasks.close', summary: 'Close an open task' })
  @ApiParam({ name: 'taskId', type: String, format: 'uuid' })
  @ApiHeader({ name: 'x-csrf-token', required: true })
  @ApiHeader({ name: 'x-correlation-id', required: false })
  @ApiResponse({ status: 200, description: 'Task closed', type: TaskResponseDto })
  @ApiErrorResponses([401, 403, 404, 409, 500])
  async close(
    @Param('taskId') taskId: string,
    @Req() request: HttpRequestLike,
  ): Promise<JsonValue> {
    const session = await SessionHttpSupport.requireSession(this.context, request);
    const result = await this.closeTaskUseCase.execute({
      taskId,
      ownerId: session.userId,
      correlationId: TaskMapper.toCorrelationId(request),
    });
    return TaskMapper.toResponse(result);
  }

  @Post(':taskId/cancel')
  @HttpCode(200)
  @ApiOperation({ operationId: 'tasks.cancel', summary: 'Cancel a draft or open task' })
  @ApiParam({ name: 'taskId', type: String, format: 'uuid' })
  @ApiHeader({ name: 'x-csrf-token', required: true })
  @ApiHeader({ name: 'x-correlation-id', required: false })
  @ApiResponse({ status: 200, description: 'Task cancelled', type: TaskResponseDto })
  @ApiErrorResponses([401, 403, 404, 409, 500])
  async cancel(
    @Param('taskId') taskId: string,
    @Req() request: HttpRequestLike,
  ): Promise<JsonValue> {
    const session = await SessionHttpSupport.requireSession(this.context, request);
    const result = await this.cancelTaskUseCase.execute({
      taskId,
      ownerId: session.userId,
      correlationId: TaskMapper.toCorrelationId(request),
    });
    return TaskMapper.toResponse(result);
  }

  @Get()
  @HttpCode(200)
  @ApiOperation({ operationId: 'tasks.list', summary: 'List open tasks' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'keyword', required: false, type: String })
  @ApiQuery({ name: 'category', required: false, enum: TASK_CATEGORIES })
  @ApiQuery({ name: 'minBudgetMinor', required: false, type: Number })
  @ApiQuery({ name: 'maxBudgetMinor', required: false, type: Number })
  @ApiQuery({ name: 'deadlineBefore', required: false, type: String })
  @ApiResponse({ status: 200, description: 'Open tasks', type: TaskPaginatedResponseDto })
  @ApiErrorResponses([401, 422, 500])
  async list(
    @Query() query: ListTasksQueryDto,
    @Req() request: HttpRequestLike,
  ): Promise<JsonValue> {
    await SessionHttpSupport.requireSession(this.context, request);
    const result = await this.listOpenTasksUseCase.execute(TaskMapper.toListOpenInput(query));
    return TaskMapper.toPaginatedResponse(result);
  }

  @Get('mine')
  @HttpCode(200)
  @ApiOperation({ operationId: 'tasks.listMine', summary: 'List my tasks' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'status', required: false, enum: TASK_STATUSES })
  @ApiResponse({ status: 200, description: 'My tasks', type: TaskPaginatedResponseDto })
  @ApiErrorResponses([401, 422, 500])
  async listMine(@Query() query: unknown, @Req() request: HttpRequestLike): Promise<JsonValue> {
    const session = await SessionHttpSupport.requireSession(this.context, request);
    const result = await this.listMyTasksUseCase.execute(
      TaskMapper.toListMineInput(session.userId, query),
    );
    return TaskMapper.toPaginatedResponse(result);
  }

  @Get(':taskId')
  @HttpCode(200)
  @ApiOperation({ operationId: 'tasks.get', summary: 'Get task details' })
  @ApiParam({ name: 'taskId', type: String, format: 'uuid' })
  @ApiResponse({ status: 200, description: 'Task details', type: TaskDetailResponseDto })
  @ApiErrorResponses([401, 403, 404, 500])
  async get(@Param('taskId') taskId: string, @Req() request: HttpRequestLike): Promise<JsonValue> {
    const session = await SessionHttpSupport.requireSession(this.context, request);
    const result = await this.getTaskDetailUseCase.execute({ taskId, userId: session.userId });
    return TaskMapper.toResponse(result);
  }
}
